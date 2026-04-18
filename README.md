# ⚽ Bolão Copa do Mundo 2026

Site completo para gerenciar o bolão da Copa do Mundo com login, palpites, ranking e painel admin.

## 🚀 Como Configurar e Publicar

### 1. Defina o e-mail do Administrador

Abra o arquivo `js/app.js` e localize a linha:

```javascript
const ADMIN_EMAIL = "admin@bolao2026.com"; // <- TROQUE PELO SEU EMAIL
```

**Troque pelo e-mail que você vai usar para fazer login como administrador.**

---

### 2. Configure o Firebase

#### No Console do Firebase (https://console.firebase.google.com):

**a) Authentication**
- Vá em `Authentication > Sign-in method`
- Ative o provedor **Email/Senha**

**b) Firestore Database**
- Vá em `Firestore Database`
- Crie o banco (modo **produção**)
- Configure as **regras de segurança**:

```firestore
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Usuários podem ler todos, mas só escrever no próprio
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }

    // Jogos: todos leem, só admin escreve
    match /jogos/{jogoId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.token.email == "SEU_EMAIL_ADMIN";
    }

    // Palpites: autenticados leem, escrevem o próprio
    match /palpites/{palpiteId} {
      allow read: if request.auth != null;
      allow create, update: if request.auth != null && request.auth.uid == resource.data.uid || request.auth.uid == request.resource.data.uid;
      allow delete: if false;
    }

    // Pontuação: todos leem, só admin escreve
    match /pontuacao/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.token.email == "SEU_EMAIL_ADMIN";
    }

    // Config: todos leem, só admin escreve
    match /config/{doc} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.token.email == "SEU_EMAIL_ADMIN";
    }
  }
}
```

> ⚠️ Substitua `SEU_EMAIL_ADMIN` pelo seu e-mail real nas regras acima!

---

### 3. Publicar no GitHub Pages

1. Crie um repositório no GitHub (ex: `bolao-copa-2026`)
2. Faça upload de todos os arquivos para o repositório
3. Vá em `Settings > Pages`
4. Em "Source", selecione `Deploy from a branch`
5. Selecione a branch `main` e pasta `/ (root)`
6. Clique em **Save**
7. Aguarde alguns minutos — seu site estará em `https://seu-usuario.github.io/bolao-copa-2026/`

---

## 📁 Estrutura de Arquivos

```
/
├── index.html          ← Página principal
├── css/
│   └── style.css       ← Estilos
├── js/
│   └── app.js          ← Lógica da aplicação + Firebase
└── README.md           ← Este arquivo
```

---

## 🎯 Funcionalidades

| Funcionalidade | Participante | Admin |
|---|---|---|
| Login / Cadastro | ✅ | ✅ |
| Ver jogos | ✅ | ✅ |
| Fazer palpites | ✅ | ✅ |
| Ver ranking | ✅ | ✅ |
| Adicionar jogos | ❌ | ✅ |
| Lançar resultados | ❌ | ✅ |
| Configurar regras/pontuação | ❌ | ✅ |
| Ver usuários | ❌ | ✅ |

---

## 🏆 Sistema de Pontuação (configurável no Admin)

- **Placar exato**: 10 pontos (padrão)
- **Vencedor correto**: 5 pontos (padrão)
- **Empate correto** (sem placar exato): 5 pontos (padrão)

Os pontos são configuráveis pelo admin no painel de administração.

---

## 📱 Responsivo

O site funciona em desktop, tablet e celular.

---

Feito com ❤️ para o bolão da galera! ⚽🏆
