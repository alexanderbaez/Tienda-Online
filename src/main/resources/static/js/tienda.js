// MODIFICACIÓN: Intentamos cargar el carrito desde localStorage al iniciar
let productosEnCarrito = JSON.parse(localStorage.getItem("carrito_techstore")) || [];

const API_URL = "http://localhost:8080/api/productos";
const API_PEDIDOS = "http://localhost:8080/api/pedidos";

// 1. Cargar productos e inicializar sesión al iniciar
document.addEventListener("DOMContentLoaded", () => {
    verificarSesion();
    cargarProductos();

    // MODIFICACIÓN: Actualizar visualmente el carrito con lo que había en localStorage
    actualizarInterfazCarrito();

    const inputBuscar = document.getElementById("inputBuscar");
    inputBuscar.addEventListener("input", (e) => {
        const valor = e.target.value;
        if (valor.trim() === "") {
            cargarProductos();
        } else {
            buscarProductos();
        }
    });
});

function verificarSesion() {
    const sesion = localStorage.getItem("usuarioSesion");
    const labelUsuario = document.getElementById("nombreUsuarioSesion");
    const btnSalir = document.getElementById("btnCerrarSesion");
    const contenedorLogin = document.getElementById("contenedorLogin");

    if (sesion) {
        const usuario = JSON.parse(sesion);
        labelUsuario.innerText = `Hola, ${usuario.nombre}`;
        btnSalir.classList.remove("d-none");

        if ((usuario.rol && usuario.rol.nombre === 'ROLE_ADMIN') || usuario.email === 'admin@tienda.com') {
            contenedorLogin.innerHTML = `
                <a href="admin-pedidos.html" class="btn btn-sm btn-warning me-2 fw-bold">
                    <i class="bi bi-gear-fill"></i> Panel Admin
                </a>`;
        } else {
            contenedorLogin.innerHTML = "";
        }
    } else {
        labelUsuario.innerText = "";
        btnSalir.classList.add("d-none");
        contenedorLogin.innerHTML = `<a href="login.html" class="btn btn-sm btn-primary">Ingresar</a>`;
    }
}

function cerrarSesion() {
    localStorage.removeItem("usuarioSesion");
    Swal.fire("Sesión cerrada", "Has salido del sistema correctamente", "info").then(() => {
        window.location.reload();
    });
}

async function cargarProductos() {
    try {
        const resp = await fetch(API_URL);
        const productos = await resp.json();
        renderizarProductos(productos);
    } catch (error) {
        console.error("Error cargando productos:", error);
    }
}

function renderizarProductos(productos) {
    const contenedor = document.getElementById("contenedorProductos");
    contenedor.innerHTML = "";

    productos.forEach(p => {
        const img = p.imagenUrl ? p.imagenUrl : 'https://via.placeholder.com/150?text=Sin+Imagen';
        const stockColor = p.stock < 3 ? 'text-danger fw-bold' : 'text-secondary';
        const stockAviso = p.stock < 3 ? '<br><span class="badge bg-danger"><i class="bi bi-exclamation-triangle"></i> ¡Últimas unidades!</span>' : '';

        contenedor.innerHTML += `
            <div class="col-md-4 mb-4">
                <div class="card product-card h-100 shadow-sm border-0">
                    <img src="${img}" class="card-img-top" alt="${p.nombre}" style="height: 200px; object-fit: contain;">
                    <div class="card-body text-center">
                        <h5 class="card-title fw-bold">${p.nombre}</h5>
                        <p class="card-text text-muted small">${p.descripcion}</p>
                        <p class="fw-bold fs-4 text-primary">$${p.precio.toFixed(2)}</p>
                        <p class="small ${stockColor}">Stock disponible: ${p.stock} ${stockAviso}</p>
                    </div>
                    <div class="card-footer bg-white border-top-0 pb-3">
                        <button class="btn btn-primary w-100 fw-bold" onclick="agregarAlCarrito(${p.id}, '${p.nombre}', ${p.precio})">
                            <i class="bi bi-cart-plus"></i> Añadir al Carrito
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
}

function agregarAlCarrito(id, nombre, precio) {
    const productoExistente = productosEnCarrito.find(p => p.id === id);
    if (productoExistente) {
        productoExistente.cantidad++;
    } else {
        productosEnCarrito.push({ id, nombre, precio, cantidad: 1 });
    }

    // MEJORA: Notificación pequeña (Toast) al agregar
    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true
    });
    Toast.fire({
        icon: 'success',
        title: `${nombre} añadido al carrito`
    });

    actualizarInterfazCarrito();
}

function actualizarInterfazCarrito() {
    // MODIFICACIÓN: Guardamos el estado actual del carrito en localStorage
    localStorage.setItem("carrito_techstore", JSON.stringify(productosEnCarrito));

    const lista = document.getElementById("listaCarrito");
    const contador = document.getElementById("contadorCarrito");
    const totalSpan = document.getElementById("totalCarrito");

    lista.innerHTML = "";
    let total = 0;
    let itemsTotales = 0;

    productosEnCarrito.forEach((p, index) => {
        total += p.precio * p.cantidad;
        itemsTotales += p.cantidad;
        lista.innerHTML += `
            <li class="list-group-item d-flex justify-content-between align-items-center">
                <div>
                    <span class="fw-bold">${p.nombre}</span><br>
                    <small class="text-muted">$${p.precio.toFixed(2)} x ${p.cantidad}</small>
                </div>
                <div class="d-flex align-items-center">
                    <span class="badge bg-primary rounded-pill me-2">$${(p.precio * p.cantidad).toFixed(2)}</span>
                    <button class="btn btn-sm btn-outline-danger border-0" onclick="eliminarDelCarrito(${index})" title="Eliminar producto">
                        <i class="bi bi-trash-fill"></i>
                    </button>
                </div>
            </li>
        `;
    });

    contador.innerText = itemsTotales;
    totalSpan.innerText = total.toFixed(2);
}

function eliminarDelCarrito(index) {
    productosEnCarrito.splice(index, 1);
    actualizarInterfazCarrito();
}

async function finalizarCompra() {
    if (productosEnCarrito.length === 0) {
        Swal.fire("Carrito vacío", "No tienes productos para comprar", "warning");
        return;
    }

    const sesion = localStorage.getItem("usuarioSesion");
    if (!sesion) {
        Swal.fire("Inicia sesión", "Debes estar logueado para realizar la compra", "warning").then(() => {
            window.location.href = "login.html";
        });
        return;
    }

    const usuarioLogueado = JSON.parse(sesion);
    const totalPedido = productosEnCarrito.reduce((acc, p) => acc + (p.precio * p.cantidad), 0);

    const pedido = {
        total: totalPedido,
        estado: "PENDIENTE",
        usuario: { id: usuarioLogueado.id },
        detalles: productosEnCarrito.map(p => ({
            producto: { id: p.id },
            cantidad: p.cantidad,
            precioUnitario: p.precio
        }))
    };

    try {
        const resp = await fetch(API_PEDIDOS, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(pedido)
        });

        if (resp.ok) {
            Swal.fire("¡Compra exitosa!", `Gracias ${usuarioLogueado.nombre}, tu pedido está en camino.`, "success").then(() => {
                productosEnCarrito = [];
                // Limpiamos localStorage al finalizar compra exitosa
                localStorage.removeItem("carrito_techstore");
                actualizarInterfazCarrito();

                const modalElement = document.getElementById('carritoModal');
                const modal = bootstrap.Modal.getInstance(modalElement);
                if (modal) modal.hide();

                window.location.reload();
            });
        } else {
            const errorText = await resp.text();
            Swal.fire("Error", "No se pudo procesar: " + errorText, "error");
        }
    } catch (error) {
        console.error("Error de conexión:", error);
        Swal.fire("Error", "Error de conexión con el servidor", "error");
    }
}

function vaciarCarrito() {
    Swal.fire({
        title: '¿Estás seguro?',
        text: "Se eliminarán todos los productos del carrito",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Sí, vaciar',
        cancelButtonText: 'Cancelar'
    }).then((result) => {
        if (result.isConfirmed) {
            productosEnCarrito = [];
            localStorage.removeItem("carrito_techstore");
            actualizarInterfazCarrito();
            Swal.fire('Vaciado', 'Tu carrito está limpio.', 'success');
        }
    });
}

async function buscarProductos() {
    const nombre = document.getElementById("inputBuscar").value;
    if (!nombre) {
        cargarProductos();
        return;
    }
    try {
        const resp = await fetch(`${API_URL}/buscar?nombre=${nombre}`);
        const productos = await resp.json();
        renderizarProductos(productos);
    } catch (error) {
        console.error("Error buscando:", error);
    }
}