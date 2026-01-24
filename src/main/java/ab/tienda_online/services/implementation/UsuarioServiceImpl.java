package ab.tienda_online.services.implementation;

import ab.tienda_online.model.Rol;
import ab.tienda_online.model.Usuario;
import ab.tienda_online.repository.RolRepository;
import ab.tienda_online.repository.UsuarioRepository;
import ab.tienda_online.services.interfaces.UsuarioService;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class UsuarioServiceImpl implements UsuarioService {

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private RolRepository rolRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    @Transactional(readOnly = true)
    public List<Usuario> findAllUsers() {
        return usuarioRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Usuario> findUserById(Long id) {
        return usuarioRepository.findById(id);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Usuario> findUserByEmail(String email) {
        return usuarioRepository.findByEmail(email);
    }

    @Override
    @Transactional
    public Usuario save(Usuario user) {
        // Validar si el email ya existe antes de intentar guardar
        if (usuarioRepository.findByEmail(user.getEmail()).isPresent()) {
            throw new RuntimeException("El correo ya está registrado en nuestra base de datos.");
        }

        user.setPassword(passwordEncoder.encode(user.getPassword()));
        user.setEnabled(false);
        user.setTokenVerificacion(UUID.randomUUID().toString());

        user.getRoles().clear();
        Rol rolDefault = rolRepository.findByNombre("ROLE_USER")
                .orElseThrow(() -> new RuntimeException("Error: ROLE_USER no encontrado."));
        user.getRoles().add(rolDefault);

        return usuarioRepository.save(user);
    }

    @Override
    @Transactional
    public Optional<Usuario> updateUser(Long id, Usuario user) {
        return usuarioRepository.findById(id).map(userDb -> {
            userDb.setNombre(user.getNombre());
            userDb.setApellido(user.getApellido());
            userDb.setTelefono(user.getTelefono());
            userDb.setDireccion(user.getDireccion());

            if (user.getEmail() != null) userDb.setEmail(user.getEmail());

            if (user.getEnabled() != null) userDb.setEnabled(user.getEnabled());

            return usuarioRepository.save(userDb);
        });
    }

    @Override
    @Transactional
    public void deleteUser(Long id) {
        usuarioRepository.deleteById(id);
    }

    @Override
    @Transactional
    public boolean actualizarPassword(Long id, String actual, String nueva) {
        Usuario user = usuarioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));

        if (passwordEncoder.matches(actual, user.getPassword())) {
            user.setPassword(passwordEncoder.encode(nueva));
            usuarioRepository.save(user);
            return true;
        }
        return false;
    }

    @Override
    @Transactional
    public boolean verificarToken(String token) {
        return usuarioRepository.findByTokenVerificacion(token).map(usuario -> {
            usuario.setEnabled(true); // Activamos la cuenta
            usuario.setTokenVerificacion(null); // Limpiamos el token
            usuarioRepository.save(usuario);
            return true;
        }).orElse(false);
    }

    @Override
    @Transactional
    public boolean cambiarPasswordConToken(String token, String passwordEncriptado) {
        return usuarioRepository.findByTokenVerificacion(token).map(user -> {
            user.setPassword(passwordEncriptado);
            user.setTokenVerificacion(null); // Limpiamos el token para que no se use dos veces
            usuarioRepository.save(user);
            return true;
        }).orElse(false);
    }
}