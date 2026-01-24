package ab.tienda_online.security;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Collection;
import java.util.stream.Collectors;

@Component
public class JwtUtil {

    private final JwtEncoder encoder;

    public JwtUtil(JwtEncoder encoder) {
        this.encoder = encoder;
    }

    public String generateToken(String username, Collection<? extends GrantedAuthority> authorities) {
        Instant now = Instant.now();
        long expiry = 36000L; // 10 horas

        // Convertimos la lista de roles en un String separado por espacios
        // Ejemplo: "ROLE_USER ROLE_ADMIN"
        String scope = authorities.stream()
                .map(GrantedAuthority::getAuthority)
                .collect(Collectors.joining(" "));

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("self")
                .issuedAt(now)
                .expiresAt(now.plusSeconds(expiry))
                .subject(username)
                .claim("scope", scope) // <--- CAMBIADO DE "roles" A "scope"
                .build();

        return this.encoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
    }
}