document.addEventListener("DOMContentLoaded", () => {
    verificarAutenticacion();
    cargarDatosDelServidor();
});

function verificarAutenticacion() {
    if (!localStorage.getItem("token")) {
        window.location.href = "login.html";
    }
}

async function cargarDatosDelServidor() {
    const sesionStr = localStorage.getItem("usuarioSesion");
    const token = localStorage.getItem("token");

    if (!sesionStr) {
        console.error("No hay sesión activa");
        return;
    }

    const sesion = JSON.parse(sesionStr);

    if (!sesion.id) {
        console.error("ERROR: El objeto de sesión no tiene ID.");
        Swal.fire("Error de Sesión", "Tu ID de usuario no fue detectado. Cierra sesión e ingresa de nuevo.", "warning");
        return;
    }

    try {
        const resp = await fetch(`http://localhost:8080/api/usuarios/${sesion.id}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (resp.ok) {
            const user = await resp.json();
            document.getElementById("userId").value = user.id;
            document.getElementById("nombre").value = user.nombre || "";
            document.getElementById("apellido").value = user.apellido || "";
            document.getElementById("email").value = user.email || "";
            document.getElementById("telefono").value = user.telefono || "";
            document.getElementById("direccion").value = user.direccion || "";
        } else {
            if(resp.status === 403) {
                Swal.fire("Permiso Denegado", "Tu usuario no tiene permiso para ver estos datos.", "error");
            }
        }
    } catch (error) {
        console.error("Error al cargar datos:", error);
    }
}

// ACTUALIZAR PERFIL (DATOS BÁSICOS)
document.getElementById("formPerfil").addEventListener("submit", async (e) => {
    e.preventDefault();
    const sesion = JSON.parse(localStorage.getItem("usuarioSesion"));
    const token = localStorage.getItem("token");

    const datos = {
        nombre: document.getElementById("nombre").value,
        apellido: document.getElementById("apellido").value,
        telefono: document.getElementById("telefono").value,
        direccion: document.getElementById("direccion").value
    };

    Swal.fire({ title: 'Actualizando...', didOpen: () => Swal.showLoading() });

    try {
        const resp = await fetch(`http://localhost:8080/api/usuarios/${sesion.id}`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(datos)
        });

        if (resp.ok) {
            const userActualizado = await resp.json();
            sesion.nombre = userActualizado.nombre;
            localStorage.setItem("usuarioSesion", JSON.stringify(sesion));
            Swal.fire("¡Éxito!", "Tus datos han sido actualizados", "success");
        } else {
            Swal.fire("Error", "No se pudo actualizar el perfil", "error");
        }
    } catch (error) {
        Swal.fire("Error", "Error de conexión", "error");
    }
});

// CAMBIAR CONTRASEÑA
async function cambiarPassword() {
    const sesion = JSON.parse(localStorage.getItem("usuarioSesion"));
    const token = localStorage.getItem("token");
    const actual = document.getElementById("passActual").value;
    const nueva = document.getElementById("passNueva").value;

    if (!actual || !nueva) {
        return Swal.fire("Campos vacíos", "Debes ingresar ambas contraseñas", "warning");
    }

    if (nueva.length < 6) {
        return Swal.fire("Seguridad", "La nueva contraseña debe tener al menos 6 caracteres", "info");
    }

    Swal.fire({ title: 'Cambiando contraseña...', didOpen: () => Swal.showLoading() });

    try {
        const resp = await fetch(`http://localhost:8080/api/usuarios/${sesion.id}/password`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ actualPassword: actual, nuevaPassword: nueva })
        });

        if (resp.ok) {
            Swal.fire("¡Éxito!", "Tu contraseña ha sido cambiada correctamente", "success");
            document.getElementById("passActual").value = "";
            document.getElementById("passNueva").value = "";
        } else {
            const errorData = await resp.json();
            Swal.fire("Error", errorData.message || "La contraseña actual es incorrecta", "error");
        }
    } catch (error) {
        Swal.fire("Error", "No hay respuesta del servidor", "error");
    }
}

// ELIMINAR CUENTA (NUEVA FUNCIONALIDAD)
async function eliminarCuenta() {
    const sesion = JSON.parse(localStorage.getItem("usuarioSesion"));
    const token = localStorage.getItem("token");

    const resultado = await Swal.fire({
        title: '¿Estás seguro?',
        text: "Esta acción eliminará tu cuenta permanentemente y no se puede deshacer.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, eliminar cuenta',
        cancelButtonText: 'Cancelar'
    });

    if (resultado.isConfirmed) {
        Swal.fire({ title: 'Eliminando cuenta...', didOpen: () => Swal.showLoading() });

        try {
            const resp = await fetch(`http://localhost:8080/api/usuarios/${sesion.id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (resp.ok) {
                await Swal.fire('Eliminada', 'Tu cuenta ha sido eliminada con éxito.', 'success');
                localStorage.clear(); // Limpiamos todo el rastro de la sesión
                window.location.href = "index.html"; // Redirigimos a la tienda
            } else {
                Swal.fire('Error', 'No se pudo eliminar la cuenta.', 'error');
            }
        } catch (error) {
            Swal.fire('Error', 'Error de conexión con el servidor.', 'error');
        }
    }
}