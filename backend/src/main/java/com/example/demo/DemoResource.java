package com.example.demo;

import jakarta.annotation.PostConstruct;
import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.MediaType;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.net.ConnectException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import java.io.IOException;
import java.time.Duration;
import java.util.Arrays;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Path("/demo")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
public class DemoResource {

  private static final Logger LOG =
          Logger.getLogger(DemoResource.class);

  private static final Set<String> METHODS = Set.of(
          "GET",
          "POST",
          "PUT",
          "PATCH",
          "DELETE"
  );

  private static final Set<String> SAFE_HEADERS = Set.of(
          "accept",
          "content-type",
          "x-correlation-id",
          "x-request-id",
          "request-id",
          "request-date",
          "app-code",
          "caller-name",
          "ocp-apim-subscription-key",
          "user-code",
          "agency-code",
          "opn-number",
          "authorization"
  );

  @ConfigProperty(name = "demo.allowed-hosts")
  String allowedHosts;

  @Inject
  SslHttpClientFactory sslHttpClientFactory;

  @Inject
  HistoryStore historyStore;

  private HttpClient client;

  @PostConstruct
  void init() throws Exception {

    client = sslHttpClientFactory.createClient();

    LOG.info("API Demo HTTP Client inicializado");
  }

  public record DemoRequest(
          String method,
          String url,
          Map<String, String> headers,
          String body,
          // Datos para el historial: flujo del menú y quién ejecuta.
          String flow,
          String user
  ) {
  }

  public record DemoResponse(
          int status,
          long durationMs,
          String body,
          Map<String, String> headers
  ) {
  }

  public record ErrorResponse(
          String message,
          String detail
  ) {
  }

  @POST
  @Path("/execute")
  public DemoResponse execute(DemoRequest input) throws Exception {

    try {

      DemoResponse response = forward(input);

      saveHistory(input, response, null);

      return response;

    } catch (WebApplicationException e) {

      saveHistory(input, null, e.getMessage());

      throw e;
    }
  }

  /** Registra la petición en el historial; un fallo al guardar no afecta la respuesta. */
  private void saveHistory(
          DemoRequest input,
          DemoResponse response,
          String error
  ) {

    if (input == null) {
      return;
    }

    try {

      historyStore.save(
              input.flow() == null ? "" : input.flow(),
              input.user() == null ? "" : input.user(),
              new HistoryStore.RequestDetail(
                      input.method(),
                      input.url(),
                      input.headers() == null
                              ? Map.of()
                              : input.headers(),
                      input.body() == null ? "" : input.body()
              ),
              response == null
                      ? null
                      : new HistoryStore.ResponseDetail(
                              response.status(),
                              response.durationMs(),
                              response.body(),
                              response.headers()
                      ),
              error
      );

    } catch (Exception e) {

      LOG.error("No se pudo guardar la petición en el historial", e);
    }
  }

  private DemoResponse forward(DemoRequest input) throws Exception {

    // 1. Validar request

    if (input == null
            || input.url() == null
            || input.method() == null) {

      throw new WebApplicationException(
              "Method and URL required",
              400
      );
    }

    String method = input.method()
            .toUpperCase(Locale.ROOT);

    if (!METHODS.contains(method)) {

      throw new WebApplicationException(
              "Unsupported HTTP method",
              400
      );
    }

    // 2. Construir URI

    URI uri;

    try {

      uri = URI.create(input.url());

    } catch (IllegalArgumentException e) {

      throw new WebApplicationException(
              "Invalid URL",
              400
      );
    }

    // 3. Validar dominio

    Set<String> allowed = Arrays.stream(
                    allowedHosts.split(",")
            )
            .map(String::trim)
            .map(value -> value.toLowerCase(Locale.ROOT))
            .collect(Collectors.toSet());

    if (!"https".equalsIgnoreCase(uri.getScheme())
            || uri.getHost() == null
            || !allowed.contains(
            uri.getHost().toLowerCase(Locale.ROOT)
    )
            || uri.getUserInfo() != null
            || uri.getPort() != -1) {

      throw new WebApplicationException(
              "Destination not allowed",
              400
      );
    }

    // 4. Diagnóstico de conexión

    LOG.info("========== API DEMO ==========");
    LOG.infof("URL: %s", uri);
    LOG.infof("HOST: %s", uri.getHost());
    LOG.infof("METHOD: %s", method);

    try {

      InetAddress[] addresses =
              InetAddress.getAllByName(uri.getHost());

      LOG.infof(
              "DNS: %s",
              Arrays.toString(addresses)
      );

    } catch (UnknownHostException e) {

      LOG.errorf(
              "No se pudo resolver el dominio: %s",
              uri.getHost()
      );

      throw new WebApplicationException(
              "DNS resolution failed",
              502
      );
    }

    LOG.info("==============================");

    // 5. Construir HTTP Request

    HttpRequest.Builder builder =
            HttpRequest.newBuilder(uri)
                    .timeout(Duration.ofSeconds(20));

    // 6. Agregar headers

    if (input.headers() != null) {

      for (Map.Entry<String, String> entry
              : input.headers().entrySet()) {

        String headerName = entry.getKey()
                .toLowerCase(Locale.ROOT);

        if (!SAFE_HEADERS.contains(headerName)) {

          throw new WebApplicationException(
                  "Header not allowed: "
                          + entry.getKey(),
                  400
          );
        }

        builder.header(
                entry.getKey(),
                entry.getValue()
        );
      }
    }

    // 7. Configurar body

    String body = input.body() == null
            ? ""
            : input.body();

    HttpRequest.BodyPublisher publisher =
            body.isEmpty()
                    ? HttpRequest.BodyPublishers.noBody()
                    : HttpRequest.BodyPublishers.ofString(body);

    builder.method(method, publisher);

    HttpRequest httpRequest = builder.build();

    // 8. Ejecutar petición

    long start = System.nanoTime();

    try {

      LOG.info("Ejecutando petición HTTP...");

      HttpResponse<String> response =
              client.send(
                      httpRequest,
                      HttpResponse.BodyHandlers.ofString()
              );

      long durationMs =
              (System.nanoTime() - start) / 1_000_000;

      LOG.infof(
              "Respuesta recibida: HTTP %d",
              response.statusCode()
      );

      LOG.infof(
              "Tiempo de respuesta: %d ms",
              durationMs
      );

      return new DemoResponse(
              response.statusCode(),
              durationMs,
              response.body(),
              Map.of(
                      "content-type",
                      response.headers()
                              .firstValue("content-type")
                              .orElse("")
              )
      );

    } catch (ConnectException e) {

      LOG.error(
              "Error de conexión hacia la API destino",
              e
      );

      throw new WebApplicationException(
              "Connection failed: " + uri.getHost(),
              502
      );

    } catch (IOException e) {

      LOG.error(
              "Error de comunicación con la API destino",
              e
      );

      throw new WebApplicationException(
              "HTTP communication failed",
              502
      );

    } catch (InterruptedException e) {

      Thread.currentThread().interrupt();

      throw new WebApplicationException(
              "HTTP request interrupted",
              503
      );
    }
  }
}
