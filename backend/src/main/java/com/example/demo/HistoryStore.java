package com.example.demo;

import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * Historial de peticiones guardado en archivos.
 *
 * <pre>
 * historial/
 *   encabezado.jsonl      una línea JSON por petición; de aquí sale el listado
 *   detalle/UUID.json     petición y respuesta completas de cada una
 * </pre>
 */
@ApplicationScoped
public class HistoryStore {

  private static final Logger LOG =
          Logger.getLogger(HistoryStore.class);

  private static final String HEADER_FILE = "encabezado.jsonl";
  private static final String DETAIL_DIR = "detalle";

  private static final DateTimeFormatter DATE =
          DateTimeFormatter.ofPattern("yyyy-MM-dd");
  private static final DateTimeFormatter TIME =
          DateTimeFormatter.ofPattern("HH:mm:ss");

  /** Carpeta del historial, relativa a donde se levanta el backend. */
  @ConfigProperty(name = "demo.history-dir", defaultValue = "historial")
  String historyDir;

  @Inject
  ObjectMapper mapper;

  /** Línea del archivo de encabezado. */
  public record Header(
          String id,
          String fecha,
          String hora,
          String flujo,
          String usuario,
          String resultado,
          String metodo,
          String url
  ) {
  }

  public record RequestDetail(
          String metodo,
          String url,
          Map<String, String> headers,
          String body
  ) {
  }

  public record ResponseDetail(
          int status,
          long duracionMs,
          String body,
          Map<String, String> headers
  ) {
  }

  /** Contenido del archivo de detalle. Si la petición falló, respuesta es null y error trae el motivo. */
  public record Detail(
          String id,
          String fecha,
          String hora,
          String flujo,
          String usuario,
          String resultado,
          RequestDetail peticion,
          ResponseDetail respuesta,
          String error
  ) {
  }

  /**
   * Guarda una petición: primero el detalle y después la línea del encabezado,
   * para que el listado nunca apunte a un detalle que no existe.
   */
  public synchronized String save(
          String flujo,
          String usuario,
          RequestDetail peticion,
          ResponseDetail respuesta,
          String error
  ) throws IOException {

    String id = UUID.randomUUID().toString();
    LocalDateTime now = LocalDateTime.now();
    String fecha = now.format(DATE);
    String hora = now.format(TIME);

    String resultado = respuesta != null
            ? String.valueOf(respuesta.status())
            : "Error: " + (error == null ? "desconocido" : error);

    Path dir = Path.of(historyDir);
    Path detailDir = dir.resolve(DETAIL_DIR);
    Files.createDirectories(detailDir);

    Detail detail = new Detail(
            id, fecha, hora, flujo, usuario, resultado,
            peticion, respuesta, error
    );

    Files.writeString(
            detailDir.resolve(id + ".json"),
            mapper.writerWithDefaultPrettyPrinter()
                    .writeValueAsString(detail),
            StandardCharsets.UTF_8
    );

    Header header = new Header(
            id, fecha, hora, flujo, usuario, resultado,
            peticion.metodo(), peticion.url()
    );

    // writeValueAsString sin pretty printer no produce saltos de línea.
    Files.writeString(
            dir.resolve(HEADER_FILE),
            mapper.writeValueAsString(header) + "\n",
            StandardCharsets.UTF_8,
            StandardOpenOption.CREATE,
            StandardOpenOption.APPEND
    );

    return id;
  }

  /** Listado a partir del archivo de encabezado, de la más reciente a la más antigua. */
  public synchronized List<Header> list() throws IOException {

    Path file = Path.of(historyDir).resolve(HEADER_FILE);

    if (!Files.isRegularFile(file)) {
      return List.of();
    }

    List<Header> headers = new ArrayList<>();

    for (String line
            : Files.readAllLines(file, StandardCharsets.UTF_8)) {

      if (line.isBlank()) {
        continue;
      }

      try {
        headers.add(mapper.readValue(line, Header.class));
      } catch (IOException e) {
        LOG.warnf("Línea de historial ilegible, se omite: %s", line);
      }
    }

    Collections.reverse(headers);

    return headers;
  }

  /** Detalle de una petición por su UUID. */
  public synchronized Optional<Detail> detail(String id) throws IOException {

    // Solo se aceptan UUID: impide pedir cualquier otro archivo del disco.
    String safeId;

    try {
      safeId = UUID.fromString(id).toString();
    } catch (IllegalArgumentException e) {
      return Optional.empty();
    }

    if (!safeId.equalsIgnoreCase(id)) {
      return Optional.empty();
    }

    Path file = Path.of(historyDir)
            .resolve(DETAIL_DIR)
            .resolve(safeId + ".json");

    if (!Files.isRegularFile(file)) {
      return Optional.empty();
    }

    return Optional.of(
            mapper.readValue(file.toFile(), Detail.class)
    );
  }

  /** Borra el encabezado y todos los detalles. */
  public synchronized void clear() throws IOException {

    Path dir = Path.of(historyDir);
    Path detailDir = dir.resolve(DETAIL_DIR);

    Files.deleteIfExists(dir.resolve(HEADER_FILE));

    if (Files.isDirectory(detailDir)) {

      try (var files = Files.list(detailDir)) {

        for (Path file : files
                .filter(Files::isRegularFile)
                .filter(f -> f.getFileName().toString().endsWith(".json"))
                .toList()) {

          Files.deleteIfExists(file);
        }
      }
    }
  }
}
