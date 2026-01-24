package ab.tienda_online.controller;

import ab.tienda_online.model.Usuario;
import ab.tienda_online.security.JwtUtil;
import ab.tienda_online.services.implementation.EmailService;
import ab.tienda_online.services.interfaces.UsuarioService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin
public class AuthController {

    private final AuthenticationManager authManager;
    private final JwtUtil jwtUtil;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private UsuarioService usuarioService;

    @Autowired
    private EmailService emailService;

    public AuthController(AuthenticationManager authManager, JwtUtil jwtUtil) {
        this.authManager = authManager;
        this.jwtUtil = jwtUtil;
    }

    // --- REGISTRO CON VERIFICACIÓN PROFESIONAL ---
    @PostMapping("/register")
    public ResponseEntity<?> registrar(@RequestBody Usuario usuario) {
        try {
            // IMPORTANTE: usamos saveUser para asegurar encriptación y token
            Usuario usuarioGuardado = usuarioService.save(usuario);

            try {
                // Envío del nuevo correo con diseño HTML
                emailService.enviarCorreoVerificacion(usuarioGuardado.getEmail(), usuarioGuardado.getTokenVerificacion());
            } catch (Exception e) {
                System.err.println("Error enviando correo HTML: " + e.getMessage());
                // No frenamos el registro, pero avisamos en consola
            }

            return ResponseEntity.ok(Map.of("message", "Usuario registrado. Revisa tu correo para activar la cuenta."));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Error al registrar: " + e.getMessage()));
        }
    }

    // --- VERIFICACIÓN DE TOKEN CON RESPUESTA VISUAL ---
    @GetMapping("/verificar")
    public ResponseEntity<String> verificarCuenta(@RequestParam("token") String token) {
        boolean verificado = usuarioService.verificarToken(token);

        if (verificado) {
            // Retornamos un HTML profesional directamente al navegador
            return ResponseEntity.ok("<html><body style='font-family:sans-serif; text-align:center; padding:50px; background-color:#f4f7f6;'>" +
                    "<div style='background:white; padding:40px; border-radius:15px; display:inline-block; shadow: 0 4px 10px rgba(0,0,0,0.1);'>" +
                    "<h1 style='color: #28a745;'>¡Cuenta activada con éxito!</h1>" +
                    "<p style='color:#555;'>Gracias por confiar en <strong>Alexander Báez - Tienda Online</strong>.</p>" +
                    "<p>Ya puedes cerrar esta pestaña y volver a la tienda para iniciar sesión.</p>" +
                    "<a href='/login.html' style='text-decoration:none; background:#007bff; color:white; padding:12px 25px; border-radius:5px; font-weight:bold;'>Ir al Login</a>" +
                    "</div></body></html>");
        } else {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("<html><body style='font-family:sans-serif; text-align:center; padding:50px;'>" +
                    "<h1 style='color: #dc3545;'>Error de activación</h1>" +
                    "<p>El enlace es inválido o ya ha sido utilizado anteriormente.</p>" +
                    "</body></html>");
        }
    }

    @PostMapping("/login")
    public Map<String, String> login(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String password = request.get("password");

        if (email == null || password == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Datos incompletos");
        }

        Usuario usuario = usuarioService.findUserByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));

        // Verificamos si la cuenta está habilitada (pasó por el mail)
        if (usuario.getEnabled() == null || !usuario.getEnabled()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tu cuenta no está activa. Revisa tu correo de Alexander Báez.");
        }

        try {
            Authentication auth = authManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, password)
            );

            String token = jwtUtil.generateToken(auth.getName(), auth.getAuthorities());
            String nombreRol = usuario.getRoles().isEmpty() ? "ROLE_USER" : usuario.getRoles().get(0).getNombre();

            return Map.of(
                    "id", String.valueOf(usuario.getId()),
                    "access_token", token,
                    "email", email,
                    "nombre", usuario.getNombre(),
                    "rol", nombreRol
            );

        } catch (AuthenticationException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Contraseña incorrecta");
        }
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> solicitarRecuperacion(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        return usuarioService.findUserByEmail(email).map(user -> {
            String token = UUID.randomUUID().toString();
            user.setTokenVerificacion(token);
            usuarioService.save(user); // Persistimos el nuevo token para el reset

            try {
                emailService.enviarCorreoRecuperacion(email, token);
            } catch (Exception e) {
                System.err.println("Error al enviar recuperación: " + e.getMessage());
            }

            return ResponseEntity.ok(Map.of("message", "Correo de recuperación enviado exitosamente."));
        }).orElse(ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Email no encontrado.")));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> restablecerPassword(@RequestBody Map<String, String> request) {
        String token = request.get("token");
        String nuevaPassword = request.get("nuevaPassword");

        // Encriptamos la nueva password antes de guardarla definitivamente
        boolean exito = usuarioService.cambiarPasswordConToken(token, passwordEncoder.encode(nuevaPassword));

        if (exito) {
            return ResponseEntity.ok(Map.of("message", "Tu contraseña ha sido actualizada correctamente."));
        }
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "El enlace ha expirado o es inválido."));
    }
}