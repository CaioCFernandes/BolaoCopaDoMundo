// ==============================
// BOLÃO COPA 2026 — APP.JS
// ==============================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
  where
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ======= FIREBASE CONFIG =======
const firebaseConfig = {
  apiKey: "AIzaSyAlKz9tCCvTDDJffNuA2oLOBkKVnXVpYUs",
  authDomain: "bolaocopa-2ccf0.firebaseapp.com",
  projectId: "bolaocopa-2ccf0",
  storageBucket: "bolaocopa-2ccf0.firebasestorage.app",
  messagingSenderId: "736837706145",
  appId: "1:736837706145:web:17e99befb5af45cb93ebe0"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ======= ADMIN EMAIL (troque pelo seu email) =======
// IMPORTANTE: Coloque aqui o e-mail da conta administradora
const ADMIN_EMAIL = "admin_bolao_copa@2026.com"; // <- TROQUE PELO SEU EMAIL

// ======= STATE =======
let currentUser = null;
let isAdmin = false;
let allJogos = [];
let currentJogoId = null;

// ======= LOADING =======
setTimeout(() => {
  const ls = document.getElementById("loading-screen");
  if (ls) { ls.style.opacity = "0"; setTimeout(() => ls.classList.add("hidden"), 500); }
}, 1800);

// ======= AUTH STATE =======
onAuthStateChanged(auth, async (user) => {
  if (user) {
    currentUser = user;
    isAdmin = user.email === ADMIN_EMAIL;
    document.getElementById("nav-username").textContent = user.displayName || user.email;
    document.getElementById("auth-page").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");
    if (isAdmin) {
      document.getElementById("nav-admin").style.display = "inline-flex";
      document.getElementById("mobile-nav-admin").classList.remove("hidden");
    }
    // Save user to Firestore
    await setDoc(doc(db, "users", user.uid), {
      uid: user.uid,
      displayName: user.displayName || "Usuário",
      email: user.email,
      isAdmin: isAdmin,
      updatedAt: serverTimestamp()
    }, { merge: true });

    loadHome();
  } else {
    currentUser = null;
    isAdmin = false;
    document.getElementById("auth-page").classList.remove("hidden");
    document.getElementById("app").classList.add("hidden");
  }
});

// ======= AUTH FORMS =======
document.getElementById("go-register").onclick = (e) => {
  e.preventDefault();
  document.getElementById("login-form").classList.add("hidden");
  document.getElementById("register-form").classList.remove("hidden");
};
document.getElementById("go-login").onclick = (e) => {
  e.preventDefault();
  document.getElementById("register-form").classList.add("hidden");
  document.getElementById("login-form").classList.remove("hidden");
};

document.getElementById("btn-login").onclick = async () => {
  const email = document.getElementById("login-email").value.trim();
  const pass = document.getElementById("login-password").value;
  const errEl = document.getElementById("login-error");
  errEl.classList.add("hidden");
  if (!email || !pass) { showError(errEl, "Preencha e-mail e senha."); return; }
  try {
    document.getElementById("btn-login").textContent = "Entrando...";
    await signInWithEmailAndPassword(auth, email, pass);
  } catch (e) {
    document.getElementById("btn-login").textContent = "ENTRAR NO BOLÃO";
    showError(errEl, getAuthError(e.code));
  }
};

document.getElementById("btn-register").onclick = async () => {
  const name = document.getElementById("reg-name").value.trim();
  const email = document.getElementById("reg-email").value.trim();
  const pass = document.getElementById("reg-password").value;
  const errEl = document.getElementById("register-error");
  errEl.classList.add("hidden");
  if (!name || !email || !pass) { showError(errEl, "Preencha todos os campos."); return; }
  if (pass.length < 6) { showError(errEl, "Senha deve ter no mínimo 6 caracteres."); return; }
  try {
    document.getElementById("btn-register").textContent = "Criando conta...";
    const cred = await createUserWithEmailAndPassword(auth, email, pass);
    await updateProfile(cred.user, { displayName: name });
    showToast("Conta criada com sucesso! Bem-vindo ao bolão! 🎉");
  } catch (e) {
    document.getElementById("btn-register").textContent = "CRIAR CONTA";
    showError(errEl, getAuthError(e.code));
  }
};

document.getElementById("btn-logout").onclick = () => signOut(auth);

// ======= NAVIGATION =======
window.showPage = function(pageName) {
  document.querySelectorAll(".page-content").forEach(p => p.classList.add("hidden"));
  document.getElementById(`page-${pageName}`)?.classList.remove("hidden");
  document.querySelectorAll(".nav-link").forEach(l => {
    l.classList.toggle("active", l.dataset.page === pageName);
  });
  document.getElementById("mobile-menu").classList.add("hidden");

  if (pageName === "home") loadHome();
  else if (pageName === "jogos") loadJogos();
  else if (pageName === "palpites") loadPalpites();
  else if (pageName === "ranking") loadRanking();
  else if (pageName === "admin" && isAdmin) loadAdmin();
};

document.querySelectorAll(".nav-link").forEach(link => {
  link.onclick = (e) => { e.preventDefault(); showPage(link.dataset.page); };
});

document.getElementById("hamburger").onclick = () => {
  document.getElementById("mobile-menu").classList.toggle("hidden");
};

// ======= FILTER TABS =======
document.querySelectorAll(".filter-tab").forEach(tab => {
  tab.onclick = () => {
    document.querySelectorAll(".filter-tab").forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    renderJogos(tab.dataset.filter);
  };
});

// ======= HOME =======
async function loadHome() {
  loadStats();
  loadHomeGames();
  loadHomeRanking();
  loadRules();
}

async function loadStats() {
  try {
    const usersSnap = await getDocs(collection(db, "users"));
    document.getElementById("stat-participantes").textContent = usersSnap.size;

    const jogosSnap = await getDocs(collection(db, "jogos"));
    document.getElementById("stat-jogos").textContent = jogosSnap.size;

    const palpitesSnap = await getDocs(collection(db, "palpites"));
    document.getElementById("stat-palpites").textContent = palpitesSnap.size;

    // Meus pontos
    if (currentUser) {
      const mySnap = await getDoc(doc(db, "pontuacao", currentUser.uid));
      document.getElementById("stat-meus-pts").textContent = mySnap.exists() ? mySnap.data().total || 0 : 0;
    }
  } catch (e) { console.error("loadStats:", e); }
}

async function loadRules() {
  try {
    const snap = await getDoc(doc(db, "config", "regras"));
    const el = document.getElementById("rules-content");
    if (snap.exists() && snap.data().texto) {
      el.innerHTML = snap.data().texto.replace(/\n/g, "<br/>");
    } else {
      el.innerHTML = `<div class='rules-empty'>Nenhuma regra definida ainda. Aguarde o administrador.</div>`;
    }
  } catch (e) {}
}

async function loadHomeGames() {
  const el = document.getElementById("home-games-list");
  try {
    const q = query(collection(db, "jogos"), orderBy("data", "asc"));
    const snap = await getDocs(q);
    const now = new Date();
    const upcoming = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(j => !j.encerrado && new Date(j.data) >= now)
      .slice(0, 4);
    if (!upcoming.length) {
      el.innerHTML = `<div class='empty-state'><div class='empty-state-icon'>📅</div><h3>Nenhum jogo agendado</h3></div>`;
      return;
    }
    el.innerHTML = upcoming.map(j => `
      <div class='game-mini-card'>
        <div class='game-mini-teams'>
          <span>${j.timeCasa}</span>
          <span class='game-mini-vs'>VS</span>
          <span>${j.timeVisitante}</span>
        </div>
        <div class='game-mini-date'>${formatDate(j.data)}</div>
      </div>
    `).join("");
  } catch (e) { el.innerHTML = `<div class='empty-state'>Erro ao carregar jogos</div>`; }
}

async function loadHomeRanking() {
  const el = document.getElementById("home-ranking-list");
  try {
    const snap = await getDocs(query(collection(db, "pontuacao"), orderBy("total", "desc")));
    const top = snap.docs.slice(0, 5).map((d, i) => ({ pos: i+1, ...d.data() }));
    if (!top.length) {
      el.innerHTML = `<div class='empty-state'><div class='empty-state-icon'>🏆</div><h3>Ranking ainda vazio</h3></div>`;
      return;
    }
    el.innerHTML = top.map(p => `
      <div class='rank-mini-card'>
        <span class='rank-mini-pos'>${p.pos}</span>
        <span class='rank-mini-name'>${p.displayName || "?"}</span>
        <span class='rank-mini-pts'>${p.total || 0}</span>
      </div>
    `).join("");
  } catch (e) { el.innerHTML = `<div class='empty-state'>Erro ao carregar ranking</div>`; }
}

// ======= JOGOS =======
async function loadJogos() {
  const el = document.getElementById("jogos-list");
  el.innerHTML = `<div class='loading-games'>Carregando jogos...</div>`;
  try {
    const q = query(collection(db, "jogos"), orderBy("data", "asc"));
    const snap = await getDocs(q);
    allJogos = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderJogos("todos");
  } catch (e) { el.innerHTML = `<div class='empty-state'>Erro ao carregar jogos.</div>`; }
}

async function renderJogos(filter) {
  const el = document.getElementById("jogos-list");
  let jogos = allJogos;
  if (filter === "pendente") jogos = jogos.filter(j => !j.encerrado);
  if (filter === "encerrado") jogos = jogos.filter(j => j.encerrado);

  if (!jogos.length) {
    el.innerHTML = `<div class='empty-state'><div class='empty-state-icon'>⚽</div><h3>Nenhum jogo encontrado</h3><p>Os jogos serão adicionados pelo administrador.</p></div>`;
    return;
  }

  // Load user palpites
  let myPalpites = {};
  if (currentUser) {
    const pSnap = await getDocs(query(collection(db, "palpites"), where("uid", "==", currentUser.uid)));
    pSnap.forEach(d => { myPalpites[d.data().jogoId] = d.data(); });
  }

  el.innerHTML = jogos.map(j => {
    const meu = myPalpites[j.id];
    const now = new Date();
    const jogoData = new Date(j.data);
    const podeApostar = !j.encerrado && jogoData > now;
    const jogoClass = j.encerrado ? "encerrado" : "";

    return `
    <div class='game-card ${jogoClass}'>
      <div class='game-meta'>
        <span class='game-fase'>${j.fase || "Grupo"} ${j.grupo ? `· ${j.grupo}` : ""}</span>
        <span class='game-date'>${formatDate(j.data)}</span>
      </div>
      <div class='game-teams'>
        <div style='flex:1;text-align:center'>
          <span class='team-flag'>${getFlagEmoji(j.timeCasa)}</span>
          <span class='team-name'>${j.timeCasa}</span>
        </div>
        ${j.encerrado
          ? `<div class='game-score'>${j.golsCasa ?? 0} - ${j.golsVisitante ?? 0}</div>`
          : `<div class='game-score pending'>vs</div>`}
        <div style='flex:1;text-align:center'>
          <span class='team-flag'>${getFlagEmoji(j.timeVisitante)}</span>
          <span class='team-name'>${j.timeVisitante}</span>
        </div>
      </div>
      <div class='game-actions'>
        ${podeApostar
          ? `<button class='btn-palpite' onclick='openPalpite("${j.id}","${j.timeCasa}","${j.timeVisitante}")'>🎯 Palpitar</button>`
          : j.encerrado ? `<span class='palpite-atual' style='color:var(--gray-600)'>✅ Encerrado</span>` : `<span class='palpite-atual' style='color:var(--red)'>🔒 Palpites fechados</span>`}
        ${meu ? `<span class='palpite-atual'>Seu palpite: <strong>${meu.golsCasa} x ${meu.golsVisitante}</strong>${meu.pontos !== undefined ? ` · <span style='color:var(--gold)'>${meu.pontos} pts</span>` : ""}</span>` : ""}
      </div>
    </div>
    `;
  }).join("");
}

// ======= PALPITES =======
async function loadPalpites() {
  const el = document.getElementById("palpites-list");
  el.innerHTML = `<div class='loading-games'>Carregando...</div>`;
  try {
    const q = query(collection(db, "jogos"), orderBy("data", "asc"));
    const snap = await getDocs(q);
    allJogos = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    let myPalpites = {};
    const pSnap = await getDocs(query(collection(db, "palpites"), where("uid", "==", currentUser.uid)));
    pSnap.forEach(d => { myPalpites[d.data().jogoId] = d.data(); });

    const now = new Date();
    if (!allJogos.length) {
      el.innerHTML = `<div class='empty-state'><div class='empty-state-icon'>🎯</div><h3>Sem jogos cadastrados</h3><p>O admin ainda não adicionou jogos.</p></div>`;
      return;
    }

    el.innerHTML = allJogos.map(j => {
      const meu = myPalpites[j.id];
      const jogoData = new Date(j.data);
      const podeApostar = !j.encerrado && jogoData > now;
      const jogoClass = j.encerrado ? "encerrado" : "";
      return `
      <div class='game-card ${jogoClass}'>
        <div class='game-meta'>
          <span class='game-fase'>${j.fase || "Grupo"} ${j.grupo ? `· ${j.grupo}` : ""}</span>
          <span class='game-date'>${formatDate(j.data)}</span>
        </div>
        <div class='game-teams'>
          <div style='flex:1;text-align:center'>
            <span class='team-flag'>${getFlagEmoji(j.timeCasa)}</span>
            <span class='team-name'>${j.timeCasa}</span>
          </div>
          ${j.encerrado
            ? `<div class='game-score'>${j.golsCasa ?? 0} - ${j.golsVisitante ?? 0}</div>`
            : `<div class='game-score pending'>vs</div>`}
          <div style='flex:1;text-align:center'>
            <span class='team-flag'>${getFlagEmoji(j.timeVisitante)}</span>
            <span class='team-name'>${j.timeVisitante}</span>
          </div>
        </div>
        <div class='game-actions'>
          ${podeApostar
            ? `<button class='btn-palpite' onclick='openPalpite("${j.id}","${j.timeCasa}","${j.timeVisitante}")'>🎯 ${meu ? "Alterar Palpite" : "Fazer Palpite"}</button>`
            : j.encerrado ? `<span class='palpite-atual' style='color:var(--gray-600)'>✅ Encerrado</span>` : `<span class='palpite-atual' style='color:var(--red)'>🔒 Fechado</span>`}
          ${meu
            ? `<span class='palpite-atual'>Palpite: <strong>${meu.golsCasa} x ${meu.golsVisitante}</strong>${meu.pontos !== undefined ? ` · <span style='color:var(--gold)'>${meu.pontos} pts</span>` : ""}</span>`
            : podeApostar ? `<span style='font-size:0.82rem;color:var(--gray-400)'>Sem palpite ainda</span>` : ""}
        </div>
      </div>
      `;
    }).join("");
  } catch (e) { el.innerHTML = `<div class='empty-state'>Erro ao carregar.</div>`; }
}

// ======= PALPITE MODAL =======
window.openPalpite = async function(jogoId, casa, visitante) {
  currentJogoId = jogoId;
  document.getElementById("modal-casa").textContent = casa;
  document.getElementById("modal-visitante").textContent = visitante;
  document.getElementById("palpite-msg").classList.add("hidden");

  // Load existing palpite
  try {
    const pid = `${currentUser.uid}_${jogoId}`;
    const snap = await getDoc(doc(db, "palpites", pid));
    if (snap.exists()) {
      document.getElementById("palpite-casa").value = snap.data().golsCasa;
      document.getElementById("palpite-visitante").value = snap.data().golsVisitante;
    } else {
      document.getElementById("palpite-casa").value = 0;
      document.getElementById("palpite-visitante").value = 0;
    }
  } catch (e) {}

  document.getElementById("modal-palpite").classList.remove("hidden");
};

document.getElementById("modal-close").onclick = closeModal;
document.getElementById("modal-overlay").onclick = closeModal;
function closeModal() { document.getElementById("modal-palpite").classList.add("hidden"); }

document.getElementById("btn-salvar-palpite").onclick = async () => {
  const gc = parseInt(document.getElementById("palpite-casa").value) || 0;
  const gv = parseInt(document.getElementById("palpite-visitante").value) || 0;
  const msgEl = document.getElementById("palpite-msg");
  try {
    const pid = `${currentUser.uid}_${currentJogoId}`;
    await setDoc(doc(db, "palpites", pid), {
      uid: currentUser.uid,
      displayName: currentUser.displayName || currentUser.email,
      jogoId: currentJogoId,
      golsCasa: gc,
      golsVisitante: gv,
      criadoEm: serverTimestamp()
    }, { merge: true });
    showToast("Palpite salvo! ⚽🎯");
    closeModal();
    // refresh current page
    const activePage = document.querySelector(".page-content:not(.hidden)");
    if (activePage?.id === "page-palpites") loadPalpites();
    else if (activePage?.id === "page-jogos") loadJogos();
  } catch (e) {
    msgEl.textContent = "Erro ao salvar palpite. Tente novamente.";
    msgEl.classList.remove("hidden");
  }
};

// ======= RANKING =======
async function loadRanking() {
  const el = document.getElementById("ranking-list");
  el.innerHTML = `<div class='loading-games'>Carregando ranking...</div>`;
  try {
    const snap = await getDocs(query(collection(db, "pontuacao"), orderBy("total", "desc")));
    if (snap.empty) {
      el.innerHTML = `<div class='empty-state'><div class='empty-state-icon'>🏆</div><h3>Ranking vazio</h3><p>Os pontos aparecem após o primeiro resultado ser lançado.</p></div>`;
      return;
    }
    const medals = ["🥇", "🥈", "🥉"];
    el.innerHTML = snap.docs.map((d, i) => {
      const p = d.data();
      const posClass = i < 3 ? `pos-${i+1}` : "";
      const isMe = d.id === currentUser?.uid ? "me" : "";
      return `
      <div class='ranking-card ${posClass} ${isMe}'>
        <span class='rank-pos'>${i+1}</span>
        ${i < 3 ? `<span class='rank-medal'>${medals[i]}</span>` : ""}
        <div class='rank-info'>
          <div class='rank-name'>${p.displayName || "?"} ${isMe ? "<span style='font-size:0.7rem;color:var(--green);'>● você</span>" : ""}</div>
          <div class='rank-detail'>${p.acertosExatos || 0} exatos · ${p.acertosVencedor || 0} vencedor</div>
        </div>
        <div>
          <div class='rank-pts'>${p.total || 0}</div>
          <div class='rank-pts-label'>pontos</div>
        </div>
      </div>`;
    }).join("");
  } catch (e) { el.innerHTML = `<div class='empty-state'>Erro ao carregar ranking.</div>`; }
}

// ======= ADMIN =======
function loadAdmin() {
  if (!isAdmin) return;
  document.querySelectorAll(".admin-tab").forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll(".admin-tab").forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".admin-panel").forEach(p => p.classList.add("hidden"));
      tab.classList.add("active");
      document.getElementById(`tab-${tab.dataset.tab}`)?.classList.remove("hidden");
      if (tab.dataset.tab === "jogos") loadAdminJogos();
      else if (tab.dataset.tab === "resultados") loadResultadosSelect();
      else if (tab.dataset.tab === "usuarios") loadAdminUsuarios();
    };
  });
  loadAdminJogos();
  setupAdminActions();
}

function setupAdminActions() {
  // Regras
  document.getElementById("btn-salvar-regras").onclick = async () => {
    const pts = {
      exato: parseInt(document.getElementById("pts-exato").value) || 10,
      vencedor: parseInt(document.getElementById("pts-vencedor").value) || 5,
      empate: parseInt(document.getElementById("pts-empate").value) || 5,
    };
    const texto = document.getElementById("regras-texto").value;
    try {
      await setDoc(doc(db, "config", "regras"), { ...pts, texto, updatedAt: serverTimestamp() }, { merge: true });
      const el = document.getElementById("regras-msg");
      el.textContent = "✅ Regras salvas com sucesso!";
      el.classList.remove("hidden");
      setTimeout(() => el.classList.add("hidden"), 3000);
      showToast("Regras salvas! ✅");
    } catch (e) { showToast("Erro ao salvar regras.", true); }
  };

  // Load current regras
  getDoc(doc(db, "config", "regras")).then(snap => {
    if (snap.exists()) {
      const d = snap.data();
      if (d.exato !== undefined) document.getElementById("pts-exato").value = d.exato;
      if (d.vencedor !== undefined) document.getElementById("pts-vencedor").value = d.vencedor;
      if (d.empate !== undefined) document.getElementById("pts-empate").value = d.empate;
      if (d.texto) document.getElementById("regras-texto").value = d.texto;
    }
  });

  // Adicionar jogo
  document.getElementById("btn-add-jogo").onclick = async () => {
    const casa = document.getElementById("jogo-casa").value.trim();
    const visitante = document.getElementById("jogo-visitante").value.trim();
    const data = document.getElementById("jogo-data").value;
    const fase = document.getElementById("jogo-fase").value;
    const grupo = document.getElementById("jogo-grupo").value.trim();
    const msgEl = document.getElementById("jogo-msg");
    if (!casa || !visitante || !data) {
      msgEl.textContent = "Preencha time casa, visitante e data.";
      msgEl.classList.remove("hidden");
      setTimeout(() => msgEl.classList.add("hidden"), 3000);
      return;
    }
    try {
      await addDoc(collection(db, "jogos"), {
        timeCasa: casa, timeVisitante: visitante,
        data: data, fase, grupo,
        encerrado: false,
        criadoEm: serverTimestamp()
      });
      document.getElementById("jogo-casa").value = "";
      document.getElementById("jogo-visitante").value = "";
      document.getElementById("jogo-data").value = "";
      document.getElementById("jogo-grupo").value = "";
      showToast("Jogo adicionado! ⚽");
      loadAdminJogos();
    } catch (e) { showToast("Erro ao adicionar jogo.", true); }
  };

  // Resultado
  document.getElementById("resultado-jogo").onchange = function() {
    const row = document.getElementById("resultado-form-row");
    const btn = document.getElementById("btn-resultado");
    if (this.value) {
      row.style.display = "grid";
      btn.classList.remove("hidden");
      const jogo = allJogos.find(j => j.id === this.value);
      if (jogo) {
        document.getElementById("resultado-casa-label").textContent = `Gols ${jogo.timeCasa}`;
        document.getElementById("resultado-visitante-label").textContent = `Gols ${jogo.timeVisitante}`;
      }
    } else {
      row.style.display = "none";
      btn.classList.add("hidden");
    }
  };

  document.getElementById("btn-resultado").onclick = async () => {
    const jogoId = document.getElementById("resultado-jogo").value;
    const gc = parseInt(document.getElementById("resultado-casa").value) || 0;
    const gv = parseInt(document.getElementById("resultado-visitante").value) || 0;
    const msgEl = document.getElementById("resultado-msg");
    try {
      document.getElementById("btn-resultado").textContent = "Calculando pontos...";
      await updateDoc(doc(db, "jogos", jogoId), {
        golsCasa: gc, golsVisitante: gv, encerrado: true
      });
      await calcularPontos(jogoId, gc, gv);
      msgEl.textContent = `✅ Resultado salvo! ${gc} x ${gv} — Pontos calculados!`;
      msgEl.classList.remove("hidden");
      document.getElementById("btn-resultado").textContent = "✅ Salvar Resultado e Pontuar";
      showToast("Resultado lançado e pontos calculados! 🎉");
      loadResultadosSelect();
    } catch (e) {
      showToast("Erro ao salvar resultado.", true);
      document.getElementById("btn-resultado").textContent = "✅ Salvar Resultado e Pontuar";
    }
  };
}

async function loadAdminJogos() {
  const el = document.getElementById("admin-jogos-list");
  try {
    const q = query(collection(db, "jogos"), orderBy("data", "asc"));
    const snap = await getDocs(q);
    allJogos = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    if (!allJogos.length) { el.innerHTML = `<div class='loading-games'>Nenhum jogo cadastrado.</div>`; return; }
    el.innerHTML = allJogos.map(j => `
      <div class='admin-game-row'>
        <div>
          <div class='game-teams-label'>${j.timeCasa} × ${j.timeVisitante}</div>
          <div class='game-info-sm'>${j.fase} · ${formatDate(j.data)} ${j.encerrado ? `· <span style='color:var(--green-light)'>Encerrado: ${j.golsCasa}x${j.golsVisitante}</span>` : ""}</div>
        </div>
        <button class='btn-delete' onclick='deleteJogo("${j.id}")'>🗑 Excluir</button>
      </div>
    `).join("");
  } catch (e) { el.innerHTML = `<div class='loading-games'>Erro ao carregar.</div>`; }
}

window.deleteJogo = async function(id) {
  if (!confirm("Excluir este jogo? Esta ação não pode ser desfeita.")) return;
  try {
    await deleteDoc(doc(db, "jogos", id));
    showToast("Jogo excluído.");
    loadAdminJogos();
  } catch (e) { showToast("Erro ao excluir.", true); }
};

async function loadResultadosSelect() {
  try {
    const q = query(collection(db, "jogos"), orderBy("data", "asc"));
    const snap = await getDocs(q);
    allJogos = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    const sel = document.getElementById("resultado-jogo");
    sel.innerHTML = `<option value="">-- Selecione o jogo --</option>` +
      allJogos.filter(j => !j.encerrado).map(j =>
        `<option value="${j.id}">${j.timeCasa} vs ${j.timeVisitante} — ${formatDate(j.data)}</option>`
      ).join("");
    document.getElementById("resultado-form-row").style.display = "none";
    document.getElementById("btn-resultado").classList.add("hidden");
    document.getElementById("resultado-msg").classList.add("hidden");
  } catch (e) {}
}

async function loadAdminUsuarios() {
  const el = document.getElementById("admin-usuarios-list");
  try {
    const snap = await getDocs(collection(db, "users"));
    if (snap.empty) { el.innerHTML = `<div class='loading-games'>Nenhum usuário ainda.</div>`; return; }
    el.innerHTML = snap.docs.map(d => {
      const u = d.data();
      return `
      <div class='admin-user-row'>
        <div>
          <div class='user-name'>${u.displayName || "?"} ${u.isAdmin ? "<span class='badge-admin'>ADMIN</span>" : ""}</div>
          <div class='user-email'>${u.email}</div>
        </div>
      </div>`;
    }).join("");
  } catch (e) { el.innerHTML = `<div class='loading-games'>Erro ao carregar usuários.</div>`; }
}

// ======= CALCULAR PONTOS =======
async function calcularPontos(jogoId, golsCasaReal, golsVisitanteReal) {
  // Get pontuacao config
  const configSnap = await getDoc(doc(db, "config", "regras"));
  const config = configSnap.exists() ? configSnap.data() : { exato: 10, vencedor: 5, empate: 5 };

  // Get all palpites for this game
  const pSnap = await getDocs(query(collection(db, "palpites"), where("jogoId", "==", jogoId)));

  for (const pDoc of pSnap.docs) {
    const p = pDoc.data();
    let pontos = 0;
    let acertoExato = false;
    let acertoVencedor = false;

    const gcR = golsCasaReal, gvR = golsVisitanteReal;
    const gcP = p.golsCasa, gvP = p.golsVisitante;

    if (gcP === gcR && gvP === gvR) {
      pontos = config.exato;
      acertoExato = true;
    } else {
      const resReal = gcR > gvR ? "C" : gcR < gvR ? "V" : "E";
      const resPalp = gcP > gvP ? "C" : gcP < gvP ? "V" : "E";
      if (resReal === resPalp) {
        pontos = resReal === "E" ? config.empate : config.vencedor;
        acertoVencedor = true;
      }
    }

    // Update palpite with points
    await updateDoc(doc(db, "palpites", pDoc.id), { pontos, acertoExato, acertoVencedor });

    // Update user totals
    const pontRef = doc(db, "pontuacao", p.uid);
    const pontSnap = await getDoc(pontRef);
    if (pontSnap.exists()) {
      await updateDoc(pontRef, {
        total: (pontSnap.data().total || 0) + pontos,
        acertosExatos: (pontSnap.data().acertosExatos || 0) + (acertoExato ? 1 : 0),
        acertosVencedor: (pontSnap.data().acertosVencedor || 0) + (acertoVencedor ? 1 : 0),
      });
    } else {
      await setDoc(pontRef, {
        uid: p.uid,
        displayName: p.displayName,
        total: pontos,
        acertosExatos: acertoExato ? 1 : 0,
        acertosVencedor: acertoVencedor ? 1 : 0,
      });
    }
  }
}

// ======= HELPERS =======
function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function getFlagEmoji(teamName) {
  const flags = {
    "Brasil": "🇧🇷", "Argentina": "🇦🇷", "França": "🇫🇷", "Alemanha": "🇩🇪",
    "Espanha": "🇪🇸", "Inglaterra": "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "Portugal": "🇵🇹", "Itália": "🇮🇹",
    "Países Baixos": "🇳🇱", "Holanda": "🇳🇱", "Uruguai": "🇺🇾", "México": "🇲🇽",
    "EUA": "🇺🇸", "Estados Unidos": "🇺🇸", "Canadá": "🇨🇦", "Japão": "🇯🇵",
    "Coreia do Sul": "🇰🇷", "Marrocos": "🇲🇦", "Senegal": "🇸🇳", "Gana": "🇬🇭",
    "Nigéria": "🇳🇬", "Colômbia": "🇨🇴", "Chile": "🇨🇱", "Equador": "🇪🇨",
    "Peru": "🇵🇪", "Venezuela": "🇻🇪", "Bélgica": "🇧🇪", "Croácia": "🇭🇷",
    "Suíça": "🇨🇭", "Polônia": "🇵🇱", "Sérvia": "🇷🇸", "Dinamarca": "🇩🇰",
    "Suécia": "🇸🇪", "Noruega": "🇳🇴", "Austrália": "🇦🇺", "Irã": "🇮🇷",
    "Arábia Saudita": "🇸🇦", "Catar": "🇶🇦", "Costa Rica": "🇨🇷", "Panamá": "🇵🇦",
  };
  return flags[teamName] || "🏳️";
}

function showToast(msg, isError = false) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = `toast${isError ? " error" : ""}`;
  t.classList.remove("hidden");
  setTimeout(() => t.classList.add("hidden"), 3000);
}

function showError(el, msg) {
  el.textContent = msg;
  el.classList.remove("hidden");
}

function getAuthError(code) {
  const msgs = {
    "auth/user-not-found": "Usuário não encontrado.",
    "auth/wrong-password": "Senha incorreta.",
    "auth/email-already-in-use": "Este e-mail já está em uso.",
    "auth/invalid-email": "E-mail inválido.",
    "auth/weak-password": "Senha muito fraca (mínimo 6 caracteres).",
    "auth/too-many-requests": "Muitas tentativas. Tente novamente mais tarde.",
    "auth/invalid-credential": "E-mail ou senha incorretos.",
  };
  return msgs[code] || "Erro ao autenticar. Tente novamente.";
}
