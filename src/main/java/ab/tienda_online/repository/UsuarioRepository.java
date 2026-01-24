package ab.tienda_online.repository;

import ab.tienda_online.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario,Long> {

    Optional<Usuario> findByEmail(String email);
    // NUEVO: Método para buscar por el token de correo
    Optional<Usuario> findByTokenVerificacion(String token);
}
