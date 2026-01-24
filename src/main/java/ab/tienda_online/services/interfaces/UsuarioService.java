package ab.tienda_online.services.interfaces;

import ab.tienda_online.model.Usuario;
import java.util.List;
import java.util.Optional;

public interface UsuarioService {
    List<Usuario> findAllUsers();
    Optional<Usuario> findUserById(Long id);
    Optional<Usuario> findUserByEmail(String email);

    // Este método lo usaremos para el registro con verificación
    Usuario save(Usuario user);

    Optional<Usuario> updateUser(Long id, Usuario user);
    void deleteUser(Long id);
    boolean actualizarPassword(Long id, String actual, String nueva);

    // Para la activación por correo
    boolean verificarToken(String token);
    boolean cambiarPasswordConToken(String token, String passwordEncriptado);
}