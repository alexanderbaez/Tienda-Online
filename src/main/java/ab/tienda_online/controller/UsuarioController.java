package ab.tienda_online.controller;

import ab.tienda_online.dtos.PasswordRequest;
import ab.tienda_online.model.Usuario;
import ab.tienda_online.services.implementation.EmailService; // Asegúrate de tener esta clase creada
import ab.tienda_online.services.interfaces.UsuarioService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {

    private final Logger logger = LoggerFactory.getLogger(UsuarioController.class);

    @Autowired
    private UsuarioService usuarioService;

    @Autowired
    private EmailService emailService; // Inyectamos el motor de correos

    @GetMapping
    public ResponseEntity<List<Usuario>> getAllUsers() {
        return ResponseEntity.ok(usuarioService.findAllUsers());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Usuario> getUserById(@PathVariable Long id) {
        return usuarioService.findUserById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Usuario user) {
        logger.info("Registrando usuario: {}", user.getEmail());

        // 1. Guardamos el usuario (el servicio le pone enabled=false y genera el token)
        Usuario nuevoUsuario = usuarioService.save(user);

        // 2. Intentamos enviar el correo
        try {
            emailService.enviarCorreoVerificacion(nuevoUsuario.getEmail(), nuevoUsuario.getTokenVerificacion());
        } catch (Exception e) {
            logger.error("Error al enviar el correo: {}", e.getMessage());
            // Opcional: Podrías avisar al frontend que el correo falló
        }

        return new ResponseEntity<>(Map.of(
                "message", "Usuario registrado con éxito. Por favor, revisa tu correo para activar tu cuenta.",
                "usuario", nuevoUsuario
        ), HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Usuario> updateUser(@PathVariable Long id, @RequestBody Usuario user) {
        return usuarioService.updateUser(id, user)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        usuarioService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/password")
    public ResponseEntity<?> changePassword(@PathVariable Long id, @RequestBody PasswordRequest request) {
        boolean actualizado = usuarioService.actualizarPassword(id, request.getActualPassword(), request.getNuevaPassword());
        if (actualizado) {
            return ResponseEntity.ok().body("{\"message\": \"Contraseña actualizada\"}");
        }
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("{\"message\": \"Error al cambiar contraseña\"}");
    }
}