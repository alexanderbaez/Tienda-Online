document.getElementById("formLogin").addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    // Mostrar un pequeño cargando (opcional)
    Swal.fire({
        title: 'Cargando...',
        didOpen: () => { Swal.showLoading() },
        allowOutsideClick: false
    });

    try {
        const resp = await fetch("http://localhost:8080/api/usuarios/login", {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (resp.ok) {
            const usuario = await resp.json();
            // GUARDAMOS EL USUARIO EN EL NAVEGADOR
            localStorage.setItem("usuarioSesion", JSON.stringify(usuario));

            Swal.fire({
                icon: 'success',
                title: '¡Bienvenido!',
                text: `Hola ${usuario.nombre}, acceso concedido.`,
                showConfirmButton: false,
                timer: 2000
            }).then(() => {
                // Redirigir según el rol si es necesario
                if (usuario.rol?.nombre === 'ROLE_ADMIN') {
                    window.location.href = "admin-pedidos.html";
                } else {
                    window.location.href = "index.html";
                }
            });
        } else {
            Swal.fire({
                icon: 'error',
                title: 'Acceso Denegado',
                text: 'Email o contraseña incorrectos',
                confirmButtonColor: '#0d6efd'
            });
        }
    } catch (error) {
        Swal.fire({
            icon: 'error',
            title: 'Error de conexión',
            text: 'No pudimos contactar con el servidor',
            confirmButtonColor: '#d33'
        });
    }
});