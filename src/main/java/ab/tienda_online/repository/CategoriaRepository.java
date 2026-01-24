package ab.tienda_online.repository;

import ab.tienda_online.model.Categoria;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CategoriaRepository extends JpaRepository<Categoria,Long> {

    // Para mostrar solo categorías activas en el menú
    List<Categoria> findByActivoTrue();
}
