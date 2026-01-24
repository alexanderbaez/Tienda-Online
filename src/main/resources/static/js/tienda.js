let productosEnCarrito = [];
const API_URL = "http://localhost:8080/api/productos";
const API_PEDIDOS = "http://localhost:8080/api/pedidos";
const API_CATEGORIAS = "http://localhost:8080/api/categorias";
const API_CARRITO = "http://localhost:8080/api/carrito";

document.addEventListener("DOMContentLoaded", () => {
    verificarSesion();
    cargarCategorias();
    cargarCarruselDestacados();
    cargarProductos();

    const sesionStr = localStorage.getItem("usuarioSesion");
    const token = localStorage.getItem("token");

    if (sesionStr && token) {
        const usuario = JSON.parse(sesionStr);
        sincronizarCarritoDesdeBackend(usuario.id, token);
    } else {
        productosEnCarrito = JSON.parse(localStorage.getItem("carrito_techstore")) || [];
        actualizarInterfazCarrito();
    }

    const inputBuscar = document.getElementById("inputBuscar");
    if (inputBuscar) {
        inputBuscar.addEventListener("input", (e) => {
            if (e.target.value.trim() === "") cargarProductos();
            else buscarProductos();
        });
    }

    // Inicialización de clics para cantidad en el detalle
    document.getElementById("btnSumar")?.addEventListener("click", () => cambiarCantidadDetalle(1));
    document.getElementById("btnRestar")?.addEventListener("click", () => cambiarCantidadDetalle(-1));
});

// --- LÓGICA DE PRODUCTOS Y CARRUSEL DE CABECERA ---

async function cargarCarruselDestacados() {
    try {
        const resp = await fetch(`${API_URL}/destacados`);
        const destacados = await resp.json();
        const inner = document.getElementById("carouselInner");
        const seccion = document.getElementById("seccionDestacados");

        if (!inner || destacados.length === 0) {
            if (seccion) seccion.classList.add("d-none");
            return;
        }

        if (seccion) seccion.classList.remove("d-none");
        inner.innerHTML = "";

        destacados.forEach((p, idx) => {
            // Limitamos a 120 caracteres para que se vea limpio
            const maxCaracteres = 120;
            const tieneMas = p.descripcion && p.descripcion.length > maxCaracteres;
            const descripcionCorta = tieneMas
                ? p.descripcion.substring(0, maxCaracteres) + "..."
                : (p.descripcion || 'Descubre lo último en tecnología en nuestra tienda.');

            inner.innerHTML += `
                <div class="carousel-item ${idx === 0 ? 'active' : ''}" data-bs-interval="5000">
                    <div class="row align-items-center bg-white p-4 p-md-5" style="min-height: 450px;">
                        <div class="col-md-6 text-center mb-4 mb-md-0">
                            <img src="${p.imagenUrl || 'https://via.placeholder.com/400'}" 
                                 class="img-fluid" style="height: 350px; object-fit: contain;" alt="${p.nombre}">
                        </div>
                        <div class="col-md-5">
                            <span class="badge bg-warning text-dark mb-2 shadow-sm">
                                <i class="bi bi-star-fill me-1"></i> PRODUCTO DESTACADO
                            </span>
                            <h2 class="display-5 fw-bold text-dark">${p.nombre}</h2>
                            
                            <div class="mb-4" style="min-height: 70px;">
                                <p class="lead text-muted small mb-0">
                                    ${descripcionCorta}
                                    ${tieneMas ? `<a href="javascript:void(0)" onclick="verDetalle(${p.id})" class="text-primary fw-bold text-decoration-none ms-1">Leer más</a>` : ''}
                                </p>
                            </div>

                            <h3 class="text-primary fw-bold mb-4">$${p.precio.toLocaleString('es-CL')}</h3>
                            <button class="btn btn-primary btn-lg rounded-pill px-5 fw-bold shadow" onclick="verDetalle(${p.id})">
                                <i class="bi bi-eye me-2"></i>Ver detalles
                            </button>
                        </div>
                    </div>
                </div>`;
        });
    } catch (e) {
        console.error("Error al cargar el carrusel:", e);
    }
}

async function cargarProductos() {
    try {
        const resp = await fetch(`${API_URL}/activos`);
        let productos = await resp.json();
        productos.sort((a, b) => (b.destacado === a.destacado) ? 0 : b.destacado ? 1 : -1);
        renderizarProductos(productos);
    } catch (e) { console.error(e); }
}

function renderizarProductos(productos) {
    const contenedor = document.getElementById("contenedorProductos");
    if (!contenedor) return;
    contenedor.innerHTML = "";

    if (productos.length === 0) {
        contenedor.innerHTML = `<div class="col-12 text-center p-5"><h3 class="text-muted">No se encontraron productos disponibles.</h3></div>`;
        return;
    }

    productos.forEach(p => {
        const img = p.imagenUrl || 'https://via.placeholder.com/220?text=TechStore';
        const catNombre = p.categoria ? p.categoria.nombre : "General";

        let stockHtml = (p.stock <= 0) ? `<span class="badge bg-danger text-white shadow-sm position-absolute" style="top:15px; right:15px; z-index:10; border-radius:20px;">AGOTADO</span>` :
            (p.stock <= 3) ? `<span class="badge bg-info text-white shadow-sm position-absolute" style="top:15px; right:15px; z-index:10; border-radius:20px;">¡ÚLTIMAS UNIDADES!</span>` : "";

        let btnDisabled = (p.stock <= 0) ? "disabled" : "";

        contenedor.innerHTML += `
            <div class="col-md-4 col-lg-3 mb-4">
                <div class="card product-card h-100 shadow-sm border-0 position-relative overflow-hidden">
                    ${stockHtml}
                    <div class="p-4 bg-light d-flex align-items-center justify-content-center" style="height: 250px;">
                        <img src="${img}" class="img-fluid" alt="${p.nombre}" 
                             style="cursor:pointer; max-height: 100%; object-fit: contain;" 
                             onclick="verDetalle(${p.id})"
                             onerror="this.src='https://placehold.co/400x400?text=Sin+Imagen'">
                    </div>
                    <div class="card-body d-flex flex-column">
                        <small class="text-muted text-uppercase mb-1" style="font-size: 0.7rem;">${catNombre}</small>
                        <h6 class="fw-bold mb-2 text-dark" style="cursor:pointer" onclick="verDetalle(${p.id})">${p.nombre}</h6>
                        <div class="mt-auto">
                            <p class="text-primary fs-5 fw-bold mb-3">$${p.precio.toLocaleString('es-CL')}</p>
                            <button class="btn btn-primary w-100 rounded-pill fw-bold shadow-sm" 
                                    onclick="agregarAlCarrito(${p.id}, '${p.nombre.replace(/'/g, "\\'")}', ${p.precio})" ${btnDisabled}>
                                <i class="bi bi-bag-plus me-2"></i>${p.stock <= 0 ? 'Sin Stock' : 'Agregar'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>`;
    });
}

// --- MODAL DETALLE CON CARRUSEL DINÁMICO ---

async function verDetalle(id) {
    try {
        const resp = await fetch(`${API_URL}/${id}`);
        const p = await resp.json();

        // 1. Cargar Similares
        cargarProductosSimilares(id);

        // 2. Llenar textos básicos
        document.getElementById("detalleNombre").innerText = p.nombre;
        document.getElementById("detallePrecio").innerText = `$${p.precio.toLocaleString('es-CL')}`;
        document.getElementById("detalleDescripcion").innerText = p.descripcion || "Sin descripción.";
        document.getElementById("detalleCategoria").innerText = p.categoria ? p.categoria.nombre : "General";

        // 3. CONSTRUIR CARRUSEL DE IMÁGENES
        const innerImg = document.getElementById("carouselInnerImagenes");
        innerImg.innerHTML = "";

        // Imagen Principal (obligatoria)
        innerImg.innerHTML += `
            <div class="carousel-item active">
                <img src="${p.imagenUrl || 'https://via.placeholder.com/450'}" class="d-block img-carrusel-detalle" alt="Imagen principal">
            </div>`;

        // Imágenes Adicionales (Galería)
        if (p.imagenes && p.imagenes.length > 0) {
            p.imagenes.forEach(imgObj => {
                innerImg.innerHTML += `
                    <div class="carousel-item">
                        <img src="${imgObj.url}" class="d-block img-carrusel-detalle" alt="Imagen adicional">
                    </div>`;
            });
        }

        // 4. Manejo de Stock
        const bStock = document.getElementById("detalleStock");
        const iCant = document.getElementById("detalleCantidad");
        const btnAdd = document.getElementById("btnAgregarDesdeDetalle");

        if (p.stock <= 0) {
            bStock.innerText = "Producto Agotado";
            bStock.className = "text-danger fw-bold";
            iCant.value = 0;
            btnAdd.disabled = true;
        } else {
            bStock.innerText = p.stock <= 3 ? `¡Solo quedan ${p.stock} unidades!` : `Disponible: ${p.stock} unidades`;
            bStock.className = p.stock <= 3 ? "text-danger fw-bold" : "text-success fw-bold";
            iCant.value = 1;
            iCant.dataset.max = p.stock;
            btnAdd.disabled = false;
        }

        btnAdd.onclick = () => {
            agregarAlCarrito(p.id, p.nombre, p.precio, parseInt(iCant.value));
            bootstrap.Modal.getInstance(document.getElementById('modalDetalleProducto')).hide();
        };

        // Reiniciar el carrusel al primer item antes de mostrar
        const myCarousel = document.querySelector('#carouselProducto');
        const carousel = new bootstrap.Carousel(myCarousel);
        carousel.to(0);

        new bootstrap.Modal(document.getElementById('modalDetalleProducto')).show();
    } catch (e) { console.error("Error al ver detalle:", e); }
}

async function cargarProductosSimilares(id) {
    const contenedor = document.getElementById("contenedorSimilares");
    if (!contenedor) return;
    contenedor.innerHTML = '<div class="text-center p-3"><div class="spinner-border text-primary spinner-border-sm"></div></div>';

    try {
        const resp = await fetch(`${API_URL}/${id}/similares`);
        const similares = await resp.json();
        contenedor.innerHTML = "";
        if (similares.length === 0) {
            contenedor.innerHTML = '<p class="text-muted small">No hay productos similares de momento.</p>';
            return;
        }
        similares.forEach(s => {
            contenedor.innerHTML += `
                <div class="col-6 col-md-3">
                    <div class="card h-100 border-0 shadow-sm p-2" style="cursor:pointer" onclick="verDetalle(${s.id})">
                        <img src="${s.imagenUrl || 'https://via.placeholder.com/150'}" class="card-img-top rounded" style="height: 120px; object-fit: contain;">
                        <div class="card-body p-2">
                            <p class="small fw-bold mb-1 text-truncate">${s.nombre}</p>
                            <p class="text-primary small fw-bold mb-0">$${s.precio.toLocaleString('es-CL')}</p>
                        </div>
                    </div>
                </div>`;
        });
    } catch (e) { console.error(e); }
}

function cambiarCantidadDetalle(cambio) {
    const input = document.getElementById("detalleCantidad");
    const max = parseInt(input.dataset.max || 1);
    let valorActual = parseInt(input.value);
    valorActual += cambio;
    if (valorActual < 1) valorActual = 1;
    if (valorActual > max) valorActual = max;
    input.value = valorActual;
}

// --- RESTO DE FUNCIONES (SESIÓN, CATEGORÍAS, CARRITO) ---

function verificarSesion() {
    const sesionStr = localStorage.getItem("usuarioSesion");
    const contenedor = document.getElementById("seccionUsuarioNav");
    const itemAdminPanel = document.getElementById("itemAdminPanel");

    if (sesionStr) {
        const usuario = JSON.parse(sesionStr);
        const rolNombre = (usuario.rol && typeof usuario.rol === 'object') ? usuario.rol.nombre : usuario.rol;
        const esAdmin = (rolNombre === 'ROLE_ADMIN') || (usuario.email === 'alexanderbaez146@gmail.com');
        if (esAdmin && itemAdminPanel) itemAdminPanel.classList.remove("d-none");

        contenedor.innerHTML = `
            <div class="dropdown">
                <button class="btn btn-outline-dark dropdown-toggle d-flex align-items-center gap-2 rounded-pill px-3 shadow-sm" 
                        type="button" data-bs-toggle="dropdown">
                    <i class="bi bi-person-circle text-primary fs-5"></i>
                    <span class="fw-bold small">${usuario.nombre || 'Cuenta'}</span>
                </button>
                <ul class="dropdown-menu dropdown-menu-end shadow border-0 mt-2">
                    <li><a class="dropdown-item py-2" href="perfil.html"><i class="bi bi-person-vcard me-2"></i>Editar Perfil</a></li>
                    <li><a class="dropdown-item py-2" href="pedidos.html"><i class="bi bi-clock-history me-2"></i>Mis Pedidos</a></li>
                    <li><hr class="dropdown-divider"></li>
                    <li><button class="dropdown-item py-2 text-danger" onclick="cerrarSesion()"><i class="bi bi-box-arrow-right me-2"></i>Cerrar Sesión</button></li>
                </ul>
            </div>`;
    } else {
        if(itemAdminPanel) itemAdminPanel.classList.add("d-none");
        contenedor.innerHTML = `<a href="login.html" class="btn btn-primary rounded-pill px-4 fw-bold shadow-sm">Ingresar</a>`;
    }
}

function cerrarSesion() { localStorage.clear(); window.location.href = "index.html"; }

async function cargarCategorias() {
    try {
        const resp = await fetch(`${API_CATEGORIAS}/activos`);
        const categorias = await resp.json();
        const contenedor = document.getElementById("contenedorCategorias");
        if (!contenedor) return;
        contenedor.innerHTML = `<button class="btn btn-outline-primary rounded-pill px-4 active" onclick="filtrarPorCategoria(null, this)">Todos</button>`;
        categorias.forEach(cat => {
            contenedor.innerHTML += `<button class="btn btn-outline-primary rounded-pill px-4 ms-2" onclick="filtrarPorCategoria(${cat.id}, this)">${cat.nombre}</button>`;
        });
    } catch (e) { console.error(e); }
}

async function filtrarPorCategoria(id, boton) {
    document.querySelectorAll("#contenedorCategorias .btn").forEach(btn => btn.classList.remove("active"));
    boton.classList.add("active");
    const url = id ? `${API_URL}/categoria/${id}` : `${API_URL}/activos`;
    try {
        const resp = await fetch(url);
        let productos = await resp.json();
        productos.sort((a, b) => (b.destacado === a.destacado) ? 0 : b.destacado ? 1 : -1);
        renderizarProductos(productos);
    } catch (e) { console.error(e); }
}

async function buscarProductos() {
    const nombre = document.getElementById("inputBuscar").value;
    try {
        const resp = await fetch(`${API_URL}/buscar?nombre=${nombre}`);
        const productos = await resp.json();
        renderizarProductos(productos);
    } catch (e) { console.error(e); }
}

async function agregarAlCarrito(id, nombre, precio, cantidad = 1) {
    const sesionStr = localStorage.getItem("usuarioSesion");
    const token = localStorage.getItem("token");

    if (sesionStr && token) {
        const usuario = JSON.parse(sesionStr);
        try {
            const url = `${API_CARRITO}/${usuario.id}/agregar?productoId=${id}&cantidad=${cantidad}`;
            const resp = await fetch(url, {
                method: "POST",
                headers: { "Authorization": `Bearer ${token}` }
            });
            if (resp.ok) await sincronizarCarritoDesdeBackend(usuario.id, token);
        } catch (e) { console.error("Error al agregar al backend:", e); }
    } else {
        const existe = productosEnCarrito.find(p => p.id === id);
        if (existe) {
            existe.cantidad += cantidad;
        } else {
            productosEnCarrito.push({ id, nombre, precio, cantidad });
        }
        actualizarInterfazCarrito();
    }
    toastSencillo("¡Producto añadido!");
}

async function sincronizarCarritoDesdeBackend(usuarioId, token) {
    try {
        const resp = await fetch(`${API_CARRITO}/${usuarioId}`, { headers: { "Authorization": `Bearer ${token}` } });
        const carritoBackend = await resp.json();
        if (carritoBackend && carritoBackend.items) {
            productosEnCarrito = carritoBackend.items.map(item => ({
                id: item.producto?.id,
                nombre: item.producto?.nombre,
                precio: item.producto?.precio,
                cantidad: item.cantidad
            }));
        }
        actualizarInterfazCarrito();
    } catch (e) { console.error("Error sincronización:", e); }
}

function actualizarInterfazCarrito() {
    const sesionStr = localStorage.getItem("usuarioSesion");
    if (!sesionStr) localStorage.setItem("carrito_techstore", JSON.stringify(productosEnCarrito));

    const lista = document.getElementById("listaCarrito");
    const totalSpan = document.getElementById("totalCarrito");
    const contador = document.getElementById("contadorCarrito");

    if (!lista) return;
    lista.innerHTML = "";
    let total = 0, items = 0;

    productosEnCarrito.forEach((p, idx) => {
        total += p.precio * p.cantidad;
        items += p.cantidad;
        lista.innerHTML += `
            <li class="list-group-item d-flex justify-content-between align-items-center py-3 border-0 border-bottom">
                <div class="me-auto">
                    <h6 class="fw-bold mb-0" style="font-size: 0.9rem;">${p.nombre}</h6>
                    <small class="text-muted">$${p.precio.toLocaleString('es-CL')} x ${p.cantidad}</small>
                </div>
                <div class="text-end">
                    <span class="fw-bold d-block mb-1 text-primary small">$${(p.precio * p.cantidad).toLocaleString('es-CL')}</span>
                    <button class="btn btn-sm btn-outline-danger border-0 p-0" onclick="eliminarDelCarrito(${idx})">
                        <i class="bi bi-x-circle fs-5"></i>
                    </button>
                </div>
            </li>`;
    });

    if (totalSpan) totalSpan.innerText = total.toLocaleString('es-CL', { minimumFractionDigits: 2 });
    if (contador) contador.innerText = items;
}

function toastSencillo(msg) {
    Swal.fire({
        toast: true, position: 'top-end', icon: 'success',
        title: msg, showConfirmButton: false, timer: 1500,
        background: '#fff', color: '#000', iconColor: '#0d6efd'
    });
}

async function vaciarCarrito() {
    const sesionStr = localStorage.getItem("usuarioSesion");
    const token = localStorage.getItem("token");
    const result = await Swal.fire({
        title: '¿Vaciar carrito?',
        text: "Se quitarán todos los productos.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#0d6efd',
        confirmButtonText: 'Sí, vaciar'
    });
    if (result.isConfirmed) {
        if (sesionStr && token) {
            const usuario = JSON.parse(sesionStr);
            try {
                await fetch(`${API_CARRITO}/${usuario.id}/limpiar`, { method: "DELETE", headers: { "Authorization": `Bearer ${token}` } });
            } catch (e) { console.error(e); }
        }
        productosEnCarrito = [];
        actualizarInterfazCarrito();
    }
}

async function eliminarDelCarrito(idx) {
    const producto = productosEnCarrito[idx];
    const sesionStr = localStorage.getItem("usuarioSesion");
    const token = localStorage.getItem("token");
    if (sesionStr && token) {
        const usuario = JSON.parse(sesionStr);
        try {
            await fetch(`${API_CARRITO}/${usuario.id}/eliminar/${producto.id}`, { method: "DELETE", headers: { "Authorization": `Bearer ${token}` } });
        } catch (e) { console.error(e); }
    }
    productosEnCarrito.splice(idx, 1);
    actualizarInterfazCarrito();
}

async function finalizarCompra() {
    const token = localStorage.getItem("token"), sesionStr = localStorage.getItem("usuarioSesion");
    if (!token || !sesionStr) {
        Swal.fire("Inicia Sesión", "Debes estar logueado", "warning").then(() => window.location.href="login.html");
        return;
    }
    if (productosEnCarrito.length === 0) return;
    const usuario = JSON.parse(sesionStr);
    try {
        const resp = await fetch(`${API_CARRITO}/${usuario.id}/checkout`, { method: "POST", headers: { "Authorization": `Bearer ${token}` } });
        if (resp.ok) {
            Swal.fire('¡Compra realizada!', 'Recibimos tu pedido.', 'success').then(() => {
                productosEnCarrito = [];
                actualizarInterfazCarrito();
                window.location.href="index.html";
            });
        }
    } catch (e) { console.error(e); }
}