// assets/js/auth.js (COMPLETO E ATUALIZADO)

// ----------------------------------------------------
// 🆕 1. LÓGICA DE INICIALIZAÇÃO (LEMBRAR E-MAIL)
// Executa assim que a página carrega para preencher o campo
// ----------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
  const emailInput = document.getElementById("email");
  const rememberCheckbox = document.getElementById("remember");

  // Verifica se estamos na tela de login e se existe um e-mail salvo
  if (emailInput && rememberCheckbox) {
    const savedEmail = localStorage.getItem("anakinx_saved_email");

    if (savedEmail) {
      emailInput.value = savedEmail;
      rememberCheckbox.checked = true; // Marca a caixinha automaticamente
    }
  }
});

// ----------------------------------------------------
// 2. LÓGICA DE REGISTRO (register.html)
// ----------------------------------------------------
const registerForm = document.getElementById("register-form");
if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    // CAPTURA DOS IDs
    const user_name = document.getElementById("user_name").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirm_password").value;
    const user_role = document.getElementById("user_role").value;

    showToast("Registrando", "Criando sua conta na Ordem...", "info");

    // Validação de senhas no Front-end
    const errorElement = document.getElementById("confirm-password-error");
    const passwordErrorElement = document.getElementById("password-error");

    if (password !== confirmPassword) {
      if (errorElement) errorElement.classList.remove("hidden");
      showToast(
        "Erro de Senha",
        "As senhas não coincidem. Tente novamente.",
        "warning"
      );
      return;
    } else {
      if (errorElement) errorElement.classList.add("hidden");
    }

    if (password.length < 6) {
      if (passwordErrorElement) passwordErrorElement.classList.remove("hidden");
      showToast(
        "Erro de Senha",
        "A senha deve ter ao menos 6 caracteres.",
        "warning"
      );
      return;
    } else {
      if (passwordErrorElement) passwordErrorElement.classList.add("hidden");
    }

    try {
      const response = await fetch(`${API_BASE_URL}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_name,
          user_email: email,
          user_password: password,
          user_role,
        }),
      });

      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || "Falha no registro. O e-mail já está em uso?"
          );
        }

        showToast(
          "Cadastro Concluído",
          "Sua conta foi criada! Faça login para entrar.",
          "success"
        );
        setTimeout(() => {
          window.location.href = "index.html";
        }, 1500);
      } else {
        const text = await response.text();
        console.error("Resposta inesperada da API (Não-JSON):", text);
        throw new Error(
          "O servidor respondeu com erro interno. Verifique a conexão com o MySQL ou se o Back-end está ativo."
        );
      }
    } catch (error) {
      console.error("Erro de Registro:", error);
      showToast("Falha no Registro", error.message, "error");
    }
  });
}

// ----------------------------------------------------
// 3. LÓGICA DE LOGIN (index.html)
// ----------------------------------------------------
const loginForm = document.getElementById("login-form");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const rememberCheckbox = document.getElementById("remember"); // 🆕 Captura o checkbox

    const email = emailInput.value;
    const password = passwordInput.value;

    showToast("Autenticando", "Verificando credenciais...", "info");

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Credenciais inválidas. Tente novamente."
        );
      }

      // --- LOGIN BEM-SUCEDIDO ---

      // 🆕 LÓGICA "LEMBRAR MEU E-MAIL"
      // Se marcado, salva o e-mail. Se desmarcado, remove.
      if (rememberCheckbox && rememberCheckbox.checked) {
        localStorage.setItem("anakinx_saved_email", email);
      } else {
        localStorage.removeItem("anakinx_saved_email");
      }

      // Captura dados do Token
      const token = data.token;
      const userRole = data.role;

      // Salva dados da SESSÃO no LocalStorage (Token e Role)
      localStorage.setItem("token", token);
      localStorage.setItem("userRole", userRole);
      localStorage.setItem("userEmail", email);

      showToast(
        "Acesso Concedido",
        "Que a Força Sombria esteja com você.",
        "success"
      );

      // Redirecionamento baseado na role
      setTimeout(() => {
        if (userRole === "Administrador") {
          window.location.href = "admin-dashboard.html";
        } else {
          window.location.href = "user-dashboard.html";
        }
      }, 1500);
    } catch (error) {
      console.error("Erro de Login:", error);
      showToast(
        "Falha no Acesso",
        error.message || "Erro de conexão com o servidor.",
        "error"
      );
    }
  });
}
