/* =========================================================
   PURE GLOW — Script da landing page
   ========================================================= */

// URL do Google Apps Script (cole aqui a URL do seu "app da web").
// Se ficar vazia, a página funciona em MODO TESTE: mostra os dados
// no console do navegador e exibe a mensagem de sucesso.
const URL_APPS_SCRIPT = "https://script.google.com/macros/s/AKfycbzdveFmOYXW8qkD8hfpf2LFz6BNIHhlbBCLzKd5YPodP2KHz-DBV4QjQWzkft-rS16Q/exec";

/* ---------- Referências aos elementos da página ---------- */
const form = document.getElementById("form-lead");
const campoNome = document.getElementById("nome");
const campoEmail = document.getElementById("email");
const campoWhatsapp = document.getElementById("whatsapp");
const campoArmadilha = document.getElementById("site-extra"); // honeypot
const campoCaptcha = document.getElementById("captcha");
const campoAceite = document.getElementById("aceite");
const caixaErros = document.getElementById("erros");
const botaoEnviar = document.getElementById("botao-enviar");
const blocoSucesso = document.getElementById("sucesso");
const perguntaCaptcha = document.getElementById("captcha-pergunta");

const TEXTO_BOTAO = botaoEnviar.textContent; // guarda o texto original do botão

/* ---------- Rodapé: ano atual automático ---------- */
document.getElementById("ano").textContent = new Date().getFullYear();

/* ---------- CAPTCHA: soma com dois números de 1 a 9 ---------- */
let resultadoCaptcha = 0;

function sortearCaptcha() {
  const a = Math.floor(Math.random() * 9) + 1; // 1 a 9
  const b = Math.floor(Math.random() * 9) + 1; // 1 a 9
  resultadoCaptcha = a + b;
  perguntaCaptcha.textContent = a + " + " + b;
  campoCaptcha.value = "";
}
sortearCaptcha();

/* ---------- MÁSCARA do WhatsApp: (00) 00000-0000 ---------- */
function aplicarMascaraWhatsapp(valor) {
  // Mantém só os números e limita a 11 dígitos (DDD + 9 dígitos)
  const n = valor.replace(/\D/g, "").slice(0, 11);

  if (n.length === 0) return "";
  if (n.length <= 2) return "(" + n;
  if (n.length <= 7) return "(" + n.slice(0, 2) + ") " + n.slice(2);
  return "(" + n.slice(0, 2) + ") " + n.slice(2, 7) + "-" + n.slice(7);
}

campoWhatsapp.addEventListener("input", function () {
  campoWhatsapp.value = aplicarMascaraWhatsapp(campoWhatsapp.value);
});

/* ---------- Exibir / limpar mensagens de erro ---------- */
function mostrarErros(lista) {
  caixaErros.innerHTML = "";
  const ul = document.createElement("ul");
  lista.forEach(function (msg) {
    const li = document.createElement("li");
    li.textContent = msg;
    ul.appendChild(li);
  });
  caixaErros.appendChild(ul);
  caixaErros.hidden = false;
}

function limparErros() {
  caixaErros.hidden = true;
  caixaErros.innerHTML = "";
  [campoNome, campoEmail, campoWhatsapp, campoCaptcha].forEach(function (c) {
    c.removeAttribute("aria-invalid");
  });
}

/* ---------- Validação dos campos ---------- */
function validar(dados) {
  const erros = [];

  // Nome obrigatório
  if (dados.nome.length < 2) {
    erros.push("Digite o seu nome.");
    campoNome.setAttribute("aria-invalid", "true");
  }

  // Precisa de e-mail OU WhatsApp (pelo menos um)
  const digitosWhats = dados.whatsapp.replace(/\D/g, "");
  if (!dados.email && !digitosWhats) {
    erros.push("Preencha pelo menos o e-mail ou o WhatsApp.");
    campoEmail.setAttribute("aria-invalid", "true");
    campoWhatsapp.setAttribute("aria-invalid", "true");
  }

  // Se o e-mail foi preenchido, precisa ter formato válido
  if (dados.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(dados.email)) {
    erros.push("Digite um e-mail válido, como voce@email.com.");
    campoEmail.setAttribute("aria-invalid", "true");
  }

  // Se o WhatsApp foi preenchido, precisa ter DDD + 9 dígitos
  if (digitosWhats && digitosWhats.length !== 11) {
    erros.push("Digite o WhatsApp completo, com DDD, no formato (00) 00000-0000.");
    campoWhatsapp.setAttribute("aria-invalid", "true");
  }

  // Captcha: a resposta precisa bater com a soma sorteada
  if (campoCaptcha.value.trim() === "" || Number(campoCaptcha.value.trim()) !== resultadoCaptcha) {
    erros.push("A resposta da soma está incorreta. Tente de novo com os novos números.");
    campoCaptcha.setAttribute("aria-invalid", "true");
    sortearCaptcha(); // sorteia outra conta
  }

  // Checkbox de consentimento
  if (!campoAceite.checked) {
    erros.push("Para continuar, aceite receber conteúdos e concorde com a política de privacidade.");
  }

  return erros;
}

/* ---------- Mostrar a tela de sucesso (esconde o formulário) ---------- */
function mostrarSucesso() {
  form.hidden = true;
  blocoSucesso.hidden = false;
  blocoSucesso.focus(); // leva o foco para a mensagem (leitores de tela)
}

/* ---------- Envio do formulário ---------- */
form.addEventListener("submit", async function (evento) {
  evento.preventDefault(); // impede o recarregamento da página
  limparErros();

  // HONEYPOT: se o campo escondido veio preenchido, é robô.
  // Finge sucesso e NÃO envia nada.
  if (campoArmadilha.value.trim() !== "") {
    mostrarSucesso();
    return;
  }

  // Dados exatamente com estes nomes: nome, email, whatsapp
  const nome = campoNome.value.trim();
  const email = campoEmail.value.trim();
  const whatsapp = campoWhatsapp.value.trim();

  const erros = validar({ nome: nome, email: email, whatsapp: whatsapp });
  if (erros.length > 0) {
    mostrarErros(erros);
    return;
  }

  // Desabilita o botão e mostra "Enviando..." durante o envio
  botaoEnviar.disabled = true;
  botaoEnviar.textContent = "Enviando...";

  try {
    if (URL_APPS_SCRIPT === "") {
      // MODO TESTE: não envia nada, só mostra os dados no console
      console.log("[Modo teste] Dados que seriam enviados:", { nome, email, whatsapp });
      await new Promise(function (resolve) { setTimeout(resolve, 600); });
    } else {
      // MODO REAL: envia para o Google Apps Script
      await fetch(URL_APPS_SCRIPT, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ nome, email, whatsapp })
      });
    }

    mostrarSucesso();
  } catch (erro) {
    // Falha de rede: avisa e deixa tentar de novo
    console.error("Erro ao enviar:", erro);
    mostrarErros(["Não foi possível enviar agora. Verifique a sua conexão e tente novamente."]);
    botaoEnviar.disabled = false;
    botaoEnviar.textContent = TEXTO_BOTAO;
  }
});
