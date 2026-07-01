import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, doc, deleteDoc, query, orderBy } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// Credenciais da Denusy
const firebaseConfig = {
    apiKey: "AIzaSyADBEIIb3D_Z4FIZwtNuG7Qrr5XnL__9Oc",
    authDomain: "denusy-87f35.firebaseapp.com",
    projectId: "denusy-87f35",
    storageBucket: "denusy-87f35.firebasestorage.app",
    messagingSenderId: "365744874580",
    appId: "1:365744874580:web:96af4efdddf8e2d44b39c1",
    measurementId: "G-9KXG4TF4RQ"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Seletores do HTML
const gridProdutos = document.getElementById('grid-produtos');
const modalAdmin = document.getElementById('modalAdmin');
const btnPainel = document.getElementById('btn-painel');
const btnFecharModal = document.getElementById('btn-fechar-modal');
const formProduto = document.getElementById('form-produto');
const btnEnviarForm = document.getElementById('btn-enviar-form');
const formLogin = document.getElementById('form-login');
const btnEntrar = document.getElementById('btn-entrar');
const btnLogout = document.getElementById('btn-logout');
const areaLogin = document.getElementById('area-login');
const areaCadastro = document.getElementById('area-cadastro');
const containerListaExcluir = document.getElementById('container-lista-excluir');
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const navMenu = document.getElementById('nav-menu');

// Seletores do Sistema de Notificações
const toastContainer = document.getElementById('toast-container');
const modalConfirma = document.getElementById('modal-confirma-excluir');
const btnConfirmarSim = document.getElementById('confirmar-sim');
const btnConfirmarNao = document.getElementById('confirmar-nao');

let idItemSelecionadoParaDeletar = null;

// --- FUNÇÃO PARA AVISOS TOAST CUSTOMIZADOS ---
function mostrarAviso(mensagem, tipo = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast-aviso ${tipo}`;
    
    let icone = '<i class="fa-solid fa-circle-info" style="color: #d4af37;"></i>';
    if(tipo === 'sucesso') icone = '<i class="fa-solid fa-circle-check" style="color: #2ed573;"></i>';
    if(tipo === 'erro') icone = '<i class="fa-solid fa-circle-exclamation" style="color: #ff4757;"></i>';

    toast.innerHTML = `${icone} <span>${mensagem}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => toast.classList.add('show'), 50);

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// --- MENU MOBILE ---
if (mobileMenuBtn && navMenu) {
    mobileMenuBtn.addEventListener('click', () => navMenu.classList.toggle('open'));
}

// --- MONITOR DE SESSÃO DO FIREBASE ---
onAuthStateChanged(auth, (user) => {
    if (user) {
        areaLogin.style.display = "none";
        areaCadastro.style.display = "block";
        btnPainel.innerHTML = `<i class="fa-solid fa-gear"></i> Painel Ativo`;
        carregarListaAdmin();
    } else {
        areaLogin.style.display = "block";
        areaCadastro.style.display = "none";
        btnPainel.innerHTML = `<i class="fa-solid fa-lock"></i> Painel Admin`;
    }
});

// --- SUBMIT DE LOGIN ---
formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const senha = document.getElementById('login-senha').value;

    btnEntrar.disabled = true;
    btnEntrar.innerText = "Verificando...";

    try {
        await signInWithEmailAndPassword(auth, email, senha);
        mostrarAviso("Acesso concedido. Bem-vindo de volta!", "sucesso");
    } catch (error) {
        console.error(error);
        mostrarAviso("E-mail ou senha incorretos.", "erro");
    } finally {
        btnEntrar.disabled = false;
        btnEntrar.innerText = "Entrar no Painel";
    }
});

// --- LOGOUT ---
btnLogout.addEventListener('click', async () => {
    await signOut(auth);
    mostrarAviso("Você saiu do painel de controle.", "info");
    modalAdmin.classList.remove('active');
});

// --- CONTROLES DE INTERFACE DO MODAL ADMIN ---
btnPainel.addEventListener('click', () => modalAdmin.classList.add('active'));
btnFecharModal.addEventListener('click', () => modalAdmin.classList.remove('active'));

// --- CARREGAR VITRINE DO PORTFÓLIO ---
async function carregarProdutos() {
    if (!gridProdutos) return;
    try {
        const q = query(collection(db, "produtos"), orderBy("criadoEm", "desc"));
        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
            gridProdutos.innerHTML = '<div class="loading">Nenhum item cadastrado no portfólio.</div>';
            return;
        }
        gridProdutos.innerHTML = '';
        querySnapshot.forEach((doc) => {
            const prod = doc.data();
            const linkWhatsApp = `https://wa.me/557499216883?text=Olá!%20Orçamento%20para:%20${encodeURIComponent(prod.titulo)}`;
            
            gridProdutos.innerHTML += `
                <div class="produto-card">
                    <div class="produto-img-box">
                        <img src="${prod.imagem}" alt="${prod.titulo}" loading="lazy">
                    </div>
                    <div class="produto-info">
                        <h3 class="produto-titulo">${prod.titulo}</h3>
                        <p class="produto-desc">${prod.descricao}</p>
                        <a href="${linkWhatsApp}" target="_blank" class="btn-orcamento">Solicitar Orçamento</a>
                    </div>
                </div>
            `;
        });
    } catch (error) {
        console.error(error);
        gridProdutos.innerHTML = '<div class="loading">Erro ao processar catálogo.</div>';
    }
}

// --- LISTAR PRODUTOS PARA EXCLUSÃO NO PAINEL ---
async function carregarListaAdmin() {
    if (!containerListaExcluir) return;
    try {
        const q = query(collection(db, "produtos"), orderBy("criadoEm", "desc"));
        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
            containerListaExcluir.innerHTML = '<p style="color: #666; font-size: 13px;">Nenhum item cadastrado.</p>';
            return;
        }
        
        containerListaExcluir.innerHTML = '';
        querySnapshot.forEach((documento) => {
            const prod = documento.data();
            const idDoc = documento.id;
            
            const linha = document.createElement('div');
            linha.className = 'item-excluir-linha';
            linha.innerHTML = `
                <span>${prod.titulo}</span>
                <button class="btn-deletar" data-id="${idDoc}">Excluir</button>
            `;
            containerListaExcluir.appendChild(linha);
        });

        // Evento nos botões para abrir a confirmação profissional
        document.querySelectorAll('.btn-deletar').forEach(botao => {
            botao.addEventListener('click', (e) => {
                idItemSelecionadoParaDeletar = e.target.getAttribute('data-id');
                modalConfirma.classList.add('active');
            });
        });

    } catch (error) {
        console.error(error);
    }
}

// --- CONTROLES DE CONFIRMAÇÃO DE DELETAR ---
btnConfirmarNao.addEventListener('click', () => {
    modalConfirma.classList.remove('active');
    idItemSelecionadoParaDeletar = null;
});

btnConfirmarSim.addEventListener('click', async () => {
    if (idItemSelecionadoParaDeletar) {
        try {
            await deleteDoc(doc(db, "produtos", idItemSelecionadoParaDeletar));
            mostrarAviso("Item removido com sucesso!", "sucesso");
            carregarProdutos();
            carregarListaAdmin();
        } catch (err) {
            console.error(err);
            mostrarAviso("Erro ao tentar remover o item.", "erro");
        } finally {
            modalConfirma.classList.remove('active');
            idItemSelecionadoParaDeletar = null;
        }
    }
});

// --- FUNÇÃO AUXILIAR PARA TRANSFORMAR FOTO EM TEXTO (BASE64) ---
function converterParaBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
}

// --- SUBMIT DO PRODUTO (SALVANDO DIRETO NO FIRESTORE SEM APIS EXTERNAS) ---
formProduto.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const titulo = document.getElementById('titulo').value;
    const descricao = document.getElementById('descricao').value;
    const inputArquivo = document.getElementById('foto-arquivo');
    
    if (inputArquivo.files.length === 0) {
        mostrarAviso("Selecione uma imagem para o produto.", "erro");
        return;
    }

    btnEnviarForm.disabled = true;
    btnEnviarForm.innerText = "Processando imagem...";

    try {
        // Converte a imagem local para uma string de texto Base64 segura
        const imagemBase64 = await converterParaBase64(inputArquivo.files[0]);
        
        btnEnviarForm.innerText = "Publicando no banco...";

        // Vincula e grava direto no Cloud Firestore da Denusy
        await addDoc(collection(db, "produtos"), {
            titulo: titulo,
            descricao: descricao,
            imagem: imagemBase64,
            criadoEm: new Date()
        });

        mostrarAviso("Item publicado com sucesso!", "sucesso");
        formProduto.reset();
        modalAdmin.classList.remove('active');
        carregarProdutos();
        carregarListaAdmin();
    } catch (error) {
        console.error(error);
        mostrarAviso("Erro ao processar e salvar o item.", "erro");
    } finally {
        btnEnviarForm.disabled = false;
        btnEnviarForm.innerText = "Publicar Item";
    }
});

document.addEventListener('DOMContentLoaded', carregarProdutos);