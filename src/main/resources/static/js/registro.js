document.getElementById("formRegistro").addEventListener("submit", async (e) => {
    e.preventDefault();

    const nombre = document.getElementById("nombre").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    if (password.length < 6) {
        Swal.fire({ icon: 'warning', title: 'Contraseña corta', text: 'Mínimo 6 caracteres.' });
        return;
    }

    // Simplificamos el objeto.
    // Es mejor que el Backend asigne el ROLE_USER automáticamente en el Service.
    const nuevoUsuario = {
        nombre: nombre,
        email: email,
        password: password
    };

    Swal.fire({
        title: 'Creando cuenta...',
        allowOutsideClick: false,
        didOpen: () => { Swal.showLoading(); }
    });

    try {
        const resp = await fetch("http://localhost:8080/api/usuarios/register", {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(nuevoUsuario)
        });

        // Leemos la respuesta una sola vez para evitar el error de "body already read"
        const data = await resp.json();

        if (resp.ok) {
            Swal.fire({
                icon: 'success',
                title: '¡Registro Exitoso!',
                text: 'Cuenta creada correctamente.',
                confirmButtonColor: '#198754'
            }).then(() => {
                window.location.href = "login.html";
            });
        } else {
            Swal.fire({
                icon: 'error',
                title: 'No se pudo registrar',
                text: data.message || 'El email ya podría estar en uso.'
            });
        }
    } catch (error) {
        console.error("Error:", error);
        Swal.fire({ icon: 'error', title: 'Error', text: 'No hay conexión con el servidor.' });
    }
});