package ab.tienda_online.repository;

import ab.tienda_online.model.Producto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Producto,Long> {

    // buscamos productos por nombre (que contenga una palabra, sin importar mayúsculas)
    List<Producto> findByNombreContainingIgnoreCase(String nombre);

    // buscamos productos de una categoría especifica
    List<Producto> findByCategoriaId(Long categoriaId);

    // buscamos solo productos activos
    List<Producto> findByActivoTrue();
}
