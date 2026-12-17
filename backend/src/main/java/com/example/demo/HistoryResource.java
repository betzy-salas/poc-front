package com.example.demo;

import jakarta.inject.Inject;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;

import java.io.IOException;
import java.util.List;

/** Consulta del historial de peticiones guardado por {@link HistoryStore}. */
@Path("/demo/history")
@Produces(MediaType.APPLICATION_JSON)
public class HistoryResource {

  @Inject
  HistoryStore store;

  /** Listado: sale del archivo de encabezado. */
  @GET
  public List<HistoryStore.Header> list() throws IOException {
    return store.list();
  }

  /** Detalle: sale del archivo de la petición, por su UUID. */
  @GET
  @Path("/{id}")
  public HistoryStore.Detail detail(@PathParam("id") String id)
          throws IOException {

    return store.detail(id)
            .orElseThrow(NotFoundException::new);
  }

  @DELETE
  public void clear() throws IOException {
    store.clear();
  }
}
