package hms.db;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URI;
import java.net.URISyntaxException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.security.cert.Certificate;
import java.security.cert.CertificateFactory;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;

/**
 * Opens JDBC connections using settings taken from environment variables only.
 * Credentials must never be written into source code or committed config files.
 *
 * Supported variables (first non-empty one wins):
 *   URL:      JDBC_DATABASE_URL, DATABASE_URL, RAILWAY_DATABASE_URL, DB_URL
 *             (either a jdbc: URL or a mysql:// / postgres:// URL with user:password)
 *   User:     DB_USER, DATABASE_USER, RAILWAY_DB_USER, MYSQL_USER, PGUSER
 *   Password: DB_PASSWORD, DATABASE_PASSWORD, RAILWAY_DB_PASSWORD, MYSQL_PASSWORD, PGPASSWORD
 *   DB_SSL_CA: the certificate (.pem) of the authority that signed the MySQL server's certificate
 *
 * A MySQL server on another computer must prove who it is (see {@link #tls}).
 */
public final class DatabaseConnection {
    private static final String[] URL_ENV_VARS = {
        "JDBC_DATABASE_URL", "DATABASE_URL", "RAILWAY_DATABASE_URL", "DB_URL"
    };
    private static final String[] USER_ENV_VARS = {
        "DB_USER", "DATABASE_USER", "RAILWAY_DB_USER", "MYSQL_USER", "PGUSER"
    };
    private static final String[] PASSWORD_ENV_VARS = {
        "DB_PASSWORD", "DATABASE_PASSWORD", "RAILWAY_DB_PASSWORD", "MYSQL_PASSWORD", "PGPASSWORD"
    };

    /** Error code of messages written here: they hold no secrets and may be shown to the user. */
    public static final int SETUP_ERROR = 90001;
    private static final String CA_ENV_VAR = "DB_SSL_CA";
    private static Properties caProperties;                 // made once; every query opens a connection

    private DatabaseConnection() {}

    /** Immutable result of resolving the connection settings. */
    private static final class Settings {
        final String jdbcUrl;
        final String username;
        final String password;

        Settings(String jdbcUrl, String username, String password) {
            this.jdbcUrl = jdbcUrl;
            this.username = username;
            this.password = password;
        }
    }

    public static Connection getConnection() throws SQLException {
        Settings settings = resolveSettings();
        loadDriver(settings.jdbcUrl);
        Properties properties = new Properties();
        if (settings.jdbcUrl.startsWith("jdbc:mysql:")) {
            properties.putAll(tls(settings.jdbcUrl, System.getenv(CA_ENV_VAR)));
        }
        if (settings.username != null) {
            properties.setProperty("user", settings.username);
        }
        if (settings.password != null) {
            properties.setProperty("password", settings.password);
        }
        try {
            return DriverManager.getConnection(settings.jdbcUrl, properties);
        } catch (SQLException ex) {
            for (Throwable t = ex; t != null; t = t.getCause()) {
                if (t instanceof javax.net.ssl.SSLException || t instanceof java.security.cert.CertificateException) {
                    throw setupError("The database server could not prove its identity, so nothing was sent to it. "
                            + "Set " + CA_ENV_VAR + " to the certificate file (.pem) of the server's authority; see the README.", ex);
                }
            }
            throw ex;
        }
    }

    /**
     * Encryption settings for a MySQL address.
     *   DB_SSL_CA given ........ the server's certificate must be signed by that authority
     *   another computer ....... the certificate must come from a public authority and carry the server's name
     *   this computer .......... encrypted when possible; the data never leaves the machine
     * An address that already contains sslMode or useSSL is left as it is.
     */
    public static Properties tls(String jdbcUrl, String caFile) throws SQLException {
        Properties p = new Properties();
        if (jdbcUrl.matches("(?i).*[?&](sslMode|useSSL)=.*")) {
            return p;
        }
        if (caFile != null && !caFile.isBlank()) {
            p.putAll(trustOnly(caFile.trim()));
            p.setProperty("sslMode", "VERIFY_CA");
        } else if (jdbcUrl.matches("(?i)jdbc:mysql://(localhost|127\\.0\\.0\\.1|\\[::1\\])([:/?].*)?")) {
            p.setProperty("sslMode", "PREFERRED");
            if (!jdbcUrl.contains("allowPublicKeyRetrieval")) {
                p.setProperty("allowPublicKeyRetrieval", "true");
            }
        } else {
            p.setProperty("sslMode", "VERIFY_IDENTITY");
        }
        return p;
    }

    /** Connector/J reads authorities from a Java key store, so the .pem file is copied into a temporary one. */
    private static synchronized Properties trustOnly(String caFile) throws SQLException {
        if (caProperties == null) {
            try (InputStream in = Files.newInputStream(Path.of(caFile))) {
                KeyStore store = KeyStore.getInstance("PKCS12");
                store.load(null, null);
                int n = 0;
                for (Certificate c : CertificateFactory.getInstance("X.509").generateCertificates(in)) {
                    store.setCertificateEntry("ca" + n++, c);
                }
                if (n == 0) {
                    throw new IOException("no certificate in the file");
                }
                Path file = Files.createTempFile("hms-ca", ".p12");
                file.toFile().deleteOnExit();
                try (OutputStream out = Files.newOutputStream(file)) {
                    store.store(out, "public".toCharArray());         // certificates are public, nothing to protect
                }
                Properties p = new Properties();
                p.setProperty("trustCertificateKeyStoreUrl", file.toUri().toString());
                p.setProperty("trustCertificateKeyStoreType", "PKCS12");
                p.setProperty("trustCertificateKeyStorePassword", "public");
                p.setProperty("fallbackToSystemTrustStore", "false");
                caProperties = p;
            } catch (IOException | GeneralSecurityException | java.nio.file.InvalidPathException ex) {
                throw setupError("The certificate file in " + CA_ENV_VAR + " cannot be read.", ex);
            }
        }
        return caProperties;
    }

    private static SQLException setupError(String message, Throwable cause) {
        return new SQLException(message, "08001", SETUP_ERROR, cause);
    }

    private static Settings resolveSettings() throws SQLException {
        String rawUrl = firstEnv(URL_ENV_VARS);
        if (rawUrl == null) {
            throw setupError("No database configured. Set the DATABASE_URL environment variable "
                    + "(for example mysql://user:password@host:3306/hms).", null);
        }

        String jdbcUrl = rawUrl;
        String urlUser = null;
        String urlPassword = null;

        if (!rawUrl.startsWith("jdbc:")) {
            try {
                URI uri = new URI(rawUrl);
                String userInfo = uri.getUserInfo();
                if (userInfo != null) {
                    String[] parts = userInfo.split(":", 2);
                    urlUser = parts[0];
                    urlPassword = parts.length > 1 ? parts[1] : null;
                }
                jdbcUrl = toJdbcUrl(uri, rawUrl);
            } catch (URISyntaxException ex) {
                throw setupError("DATABASE_URL is not a valid address.", null);      // the cause would contain the password
            }
        }

        String user = firstEnv(USER_ENV_VARS);
        String password = firstEnv(PASSWORD_ENV_VARS);
        return new Settings(jdbcUrl,
                user != null ? user : urlUser,
                password != null ? password : urlPassword);
    }

    private static String toJdbcUrl(URI uri, String rawUrl) {
        String scheme = uri.getScheme();
        String host = uri.getHost();
        String path = uri.getPath();
        if (scheme == null || host == null || path == null || path.isBlank()) {
            return rawUrl;
        }

        int port = uri.getPort();
        String query = uri.getQuery();
        String databaseName = path.startsWith("/") ? path.substring(1) : path;
        String hostPort = host + (port > 0 ? ":" + port : "");

        switch (scheme) {
            case "postgres":
            case "postgresql":
                return "jdbc:postgresql://" + hostPort + "/" + databaseName
                        + ((query == null || query.isBlank()) ? "?sslmode=require" : "?" + query);
            case "mysql":
                return "jdbc:mysql://" + hostPort + "/" + databaseName
                        + ((query == null || query.isBlank())
                                ? "?connectTimeout=10000"
                                : "?" + query);
            default:
                return "jdbc:" + scheme + "://" + hostPort + "/" + databaseName
                        + ((query == null || query.isBlank()) ? "" : "?" + query);
        }
    }

    private static String firstEnv(String[] names) {
        for (String name : names) {
            String value = System.getenv(name);
            if (value != null && !value.isBlank()) {
                return value.trim();
            }
        }
        return null;
    }

    private static void loadDriver(String jdbcUrl) throws SQLException {
        String driver = null;
        if (jdbcUrl.startsWith("jdbc:mysql:")) {
            driver = "com.mysql.cj.jdbc.Driver";
        } else if (jdbcUrl.startsWith("jdbc:postgresql:")) {
            driver = "org.postgresql.Driver";
        } else if (jdbcUrl.startsWith("jdbc:sqlite:")) {
            driver = "org.sqlite.JDBC";
        }
        if (driver == null) {
            return;
        }
        try {
            Class.forName(driver);
        } catch (ClassNotFoundException ex) {
            throw setupError("JDBC driver " + driver + " is not on the classpath. "
                    + "Add the matching jar from the lib folder.", ex);
        }
    }
}
