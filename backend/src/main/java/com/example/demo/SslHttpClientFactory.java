package com.example.demo;

import jakarta.enterprise.context.ApplicationScoped;

import javax.net.ssl.*;
import java.io.InputStream;
import java.net.http.HttpClient;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

@ApplicationScoped
public class SslHttpClientFactory {

  private static final Path CERT_PATH =
          Path.of("src/main/resources/cert");

  public HttpClient createClient() throws Exception {

    KeyStore trustStore = KeyStore.getInstance(
            KeyStore.getDefaultType()
    );

    // Conserva los certificados confiables de Java.
    String javaHome = System.getProperty("java.home");

    Path defaultTrustStore = Path.of(
            javaHome, "lib", "security", "cacerts"
    );

    try (InputStream input = Files.newInputStream(defaultTrustStore)) {
      trustStore.load(input, "changeit".toCharArray());
    }

    CertificateFactory factory =
            CertificateFactory.getInstance("X.509");

    int index = 0;

    if (Files.isDirectory(CERT_PATH)) {

      try (var files = Files.list(CERT_PATH)) {

        List<Path> certificates = files
                .filter(Files::isRegularFile)
                .filter(this::isCertificate)
                .sorted()
                .toList();

        for (Path certificatePath : certificates) {

          try (InputStream input =
                       Files.newInputStream(certificatePath)) {

            var loadedCertificates =
                    factory.generateCertificates(input);

            for (var certificate : loadedCertificates) {

              if (certificate instanceof X509Certificate x509) {

                trustStore.setCertificateEntry(
                        "custom-cert-" + index++,
                        x509
                );

                System.out.println(
                        "Certificado cargado: "
                                + certificatePath.getFileName()
                );
              }
            }
          }
        }
      }
    }

    TrustManagerFactory trustManagerFactory =
            TrustManagerFactory.getInstance(
                    TrustManagerFactory.getDefaultAlgorithm()
            );

    trustManagerFactory.init(trustStore);

    SSLContext sslContext =
            SSLContext.getInstance("TLS");

    sslContext.init(
            null,
            trustManagerFactory.getTrustManagers(),
            null
    );

    return HttpClient.newBuilder()
            .sslContext(sslContext)
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofSeconds(5))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();
  }

  private boolean isCertificate(Path path) {

    String filename = path.getFileName()
            .toString()
            .toLowerCase();

    return filename.endsWith(".crt")
            || filename.endsWith(".cer")
            || filename.endsWith(".pem");
  }
}
