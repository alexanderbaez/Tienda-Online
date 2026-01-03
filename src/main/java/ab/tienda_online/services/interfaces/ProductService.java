package ab.tienda_online.services.interfaces;

import ab.tienda_online.model.Producto;

import java.util.List;

public interface ProductService {
    List<Producto> findAll();
    Producto findById(Long id);
    Producto save(Producto producto);
    void delete(Long id);
    Producto update(Long id, Producto producto);

    List<Producto> buscarPorNombre(String nombre);
    List<Producto> listarPorCategoria(Long categoriaId);
    List<Producto> listarActivos();
}
