package ab.tienda_online.repository;

import ab.tienda_online.model.Producto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Producto,Long> {

    // buscamos solo productos activos
    List<Producto> findByActivoTrue();

    // Buscar productos por categoría y que estén activos
    List<Producto> findByCategoriaIdAndActivoTrue(Long categoriaId);

    // Buscar por nombre (para el buscador de la tienda)
    List<Producto> findByNombreContainingIgnoreCaseAndActivoTrue(String nombre);

    // Obtener los productos destacados para el home
    List<Producto> findByDestacadoTrueAndActivoTrue();

    // Obtener todos los activos ordenados por los más nuevos primero
    List<Producto> findByActivoTrueOrderByFechaCreacionDesc();

    @Query("SELECT p FROM Producto p WHERE p.categoria.id = :categoriaId AND p.id <> :productoId AND p.activo = true")
    List<Producto> findTop4ByCategoriaIdAndIdNot(@Param("categoriaId") Long categoriaId, @Param("productoId") Long productoId);

}
