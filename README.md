Sistema de Gestão Académica (Node.js + MongoDB)

Aplicação web para gerir cursos, disciplinas, planos de estudo, matrículas e pautas de uma instituição de ensino superior. Tem três perfis de utilizador (Aluno, Funcionário e Gestor), cada um com permissões próprias.

Foi desenvolvida no 2.º semestre do CTeSP em Desenvolvimento Web e Multimédia (IPCA/UPCA). É a migração para Node.js e MongoDB de uma versão anterior em PHP e MySQL (TP1S2).

Funcionalidades

Autenticação e utilizadores

Registo com fotografia de perfil (upload), login e logout com sessões guardadas no MongoDB
Contas novas ficam pendentes até serem aprovadas por um gestor
Pedidos de alteração de perfil sujeitos a aprovação
Notificações para os alunos (aprovações, rejeições, etc.)

Gestão académica

Cursos e disciplinas: listagem, detalhe e gestão completa (criar, editar, remover)
Planos de estudo: associação de disciplinas a cursos
Matrículas: pedido pelo aluno, aprovação ou rejeição pelo gestor, pedido de anulação
Pautas: criação de pautas por disciplina e lançamento de notas por aluno

Permissões por perfil

Ação	Aluno	Funcionário	Gestor
Consultar cursos, disciplinas e planos de estudo	✓	✓	✓
Pedir matrícula e anulação	✓		
Criar pautas e lançar notas		✓	✓
Aprovar matrículas e utilizadores			✓
Gerir cursos, disciplinas e gestores			✓
Tecnologias
Camada	Stack
Back-end	Node.js (ES Modules), Express 4
Vistas	EJS, CSS, JavaScript (navegação dinâmica com AJAX)
Base de dados	MongoDB (driver oficial)
Sessões	express-session + connect-mongo
Uploads	Multer
Outros	dotenv, morgan, cookie-parser, nodemon
Estrutura do projeto
nodejs/
├── server.js            # Ponto de entrada: middleware, rotas e arranque do servidor
├── config/              # Ligação ao MongoDB e constantes (coleções, estados)
├── constants/           # Perfis de utilizador (ALUNO, FUNCIONARIO, GESTOR)
├── controllers/         # Lógica de negócio (cursos, disciplinas, matrículas, pautas…)
├── middleware/          # Autenticação e controlo de acesso por perfil
├── models/              # Acesso aos dados (User, Curso, Disciplina, Pauta…)
├── routes/              # Rotas de páginas e da API REST (/api/…)
├── views/               # Páginas EJS (shared/ e admin/)
├── public/              # CSS, JavaScript do cliente e imagens
├── scripts/             # seed.js (dados de exemplo) e migrate_roles.js
└── utils/               # Funções auxiliares
Instalação
Pré-requisitos
Node.js 18 ou superior
MongoDB a correr localmente, ou uma base de dados no MongoDB Atlas
Passos
Clonar o repositório e instalar as dependências:
bash
git clone https://github.com/BragaIPCA27/TP2S2-Node.git
cd TP2S2-Node/nodejs
npm install
Criar o ficheiro nodejs/.env (opcional; sem ele são usados os valores por omissão):
env
PORT=3000
MONGO_URI=mongodb://localhost:27017
MONGO_DB=ipca
SESSION_SECRET=uma_string_secreta_longa
NODE_ENV=development
Carregar os dados de exemplo (apaga e recria as coleções):
bash
npm run seed
Arrancar a aplicação:
bash
npm start        # modo normal
npm run dev      # modo desenvolvimento, reinicia ao guardar (nodemon)
Abrir http://localhost:3000. Se a porta 3000 estiver ocupada, o servidor usa automaticamente a seguinte.
Contas de demonstração

Criadas pelo npm run seed:

Perfil	Login	Palavra-passe
Gestor	gestor	admin
Funcionário	func	1234
Aluno	aluno	1234
Aluno	aluno1	1234

Estas contas servem apenas para testes locais.

API REST

Todas as rotas exigem sessão iniciada. As operações de escrita estão limitadas ao perfil indicado na tabela de permissões.

Recurso	Endpoint base
Cursos	/api/cursos
Disciplinas	/api/disciplinas
Matrículas	/api/matriculas
Pautas	/api/pautas
Utilizadores	/api/users
Notificações	/api/notificacoes
Autor

Diogo Neves · github.com/BragaIPCA27
