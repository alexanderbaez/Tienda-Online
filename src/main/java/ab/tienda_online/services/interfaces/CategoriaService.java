package ab.tienda_online.services.interfaces;

import ab.tienda_online.model.Categoria;
import org.springframework.stereotype.Service;

import java.util.List;

public interface CategoriaService {
    List<Categoria> findAll();
    Categoria findById(Long id);
    Categoria save(Categoria categoria);
    Categoria update(Long id, Categoria categoria);
    void delete(Long id);
}
