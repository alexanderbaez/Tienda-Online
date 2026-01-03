package ab.tienda_online.services.interfaces;

import ab.tienda_online.model.Usuario;

import java.util.List;

public interface UsuarioService {

    Usuario register(Usuario usuario);
    Usuario findByEmail(String email);

    List<Usuario> findAll();

    Usuario login(String email, String password);

    Usuario buscarPorId(Long id);

    void eliminar(Long id);

    Usuario actualizar(Long id, Usuario usuarioDetalles);
}
