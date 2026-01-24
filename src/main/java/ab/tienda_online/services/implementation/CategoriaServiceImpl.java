package ab.tienda_online.services.implementation;

import ab.tienda_online.model.Categoria;
import ab.tienda_online.repository.CategoriaRepository;
import ab.tienda_online.services.interfaces.CategoriaService;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class CategoriaServiceImpl implements CategoriaService {

    private final CategoriaRepository categoriaRepository;

    public CategoriaServiceImpl(CategoriaRepository categoriaRepository){
        this.categoriaRepository = categoriaRepository;
    }

    @Override
    public List<Categoria> findAll() {
        return categoriaRepository.findAll();
    }

    @Override
    public Categoria findById(Long id) {
        return categoriaRepository.findById(id).orElse(null);
    }

    @Override
    public Categoria save(Categoria categoria) {
        return categoriaRepository.save(categoria);
    }

    @Override
    public Categoria update(Long id, Categoria categoriaDetalles) {
        return categoriaRepository.findById(id).map(categoria -> {
            categoria.setNombre(categoriaDetalles.getNombre());
            categoria.setDescripcion(categoriaDetalles.getDescripcion());
            categoria.setImagenUrl(categoriaDetalles.getImagenUrl());
            categoria.setActivo(categoriaDetalles.getActivo());

            // Actualizar slug si el nombre cambió
            if (categoriaDetalles.getNombre() != null) {
                categoria.setSlug(categoriaDetalles.getNombre().toLowerCase()
                        .replace(" ", "-")
                        .replaceAll("[^a-z0-9-]", ""));
            }

            return categoriaRepository.save(categoria);
        }).orElse(null);
    }

    @Override
    public void delete(Long id) {
        categoriaRepository.deleteById(id);
    }
}