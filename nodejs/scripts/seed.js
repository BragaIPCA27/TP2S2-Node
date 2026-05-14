import { getDB, connectDB, closeDB } from '../config/database.js';
import dotenv from 'dotenv';

dotenv.config();

const seedData = async () => {
  try {
    await connectDB();
    const db = getDB();

    console.log('🔄 A limpar coleções existentes...');
    
    // Limpar coleções
    await db.collection('users').deleteMany({});
    await db.collection('cursos').deleteMany({});
    await db.collection('disciplinas').deleteMany({});
    await db.collection('plano_estudos').deleteMany({});
    await db.collection('matriculas').deleteMany({});
    await db.collection('pautas').deleteMany({});
    await db.collection('pauta_notas').deleteMany({});

    console.log('✓ Coleções limpas');

    // ========== USERS ==========
    console.log('📝 A inserir utilizadores...');
    const users = [
      {
        login: 'gestor',
        pwd: '21232f297a57a5a743894a0e4a801fc3', // admin
        grupo: ROLES.GESTOR,
        grupo_nome: ROLES.GESTOR,
        approval_status: 'APPROVED',
        approved_by: null,
        approved_at: null,
        created_at: new Date('2026-03-13 15:30:25'),
        updated_at: null,
      },
      {
        login: 'func',
        pwd: '81dc9bdb52d04dc20036dbd8313ed055', // 1234
        grupo: 'FUNCIONARIO',
        grupo_nome: 'FUNCIONARIO',
        approval_status: 'APPROVED',
        approved_by: 'gestor',
        approved_at: new Date('2026-03-13 15:30:25'),
        created_at: new Date('2026-03-13 15:30:25'),
        updated_at: null,
        perfil: {
          nome: 'Pedro Borges',
          email: 'pedro@pedro.pt',
          telefone: '3798989898',
          morada: 'avenida',
        },
      },
      {
        login: 'aluno1',
        pwd: '81dc9bdb52d04dc20036dbd8313ed055', // 1234
        grupo: 'ALUNO',
        grupo_nome: 'ALUNO',
        approval_status: 'APPROVED',
        approved_by: 'gestor',
        approved_at: new Date('2026-03-13 19:23:47'),
        created_at: new Date('2026-03-13 19:23:35'),
        updated_at: null,
        perfil: {
          nome: 'Jorge Miguel',
          email: 'frota@frota.pt',
          telefone: '9145066759',
          morada: 'Rua do Mes',
        },
      },
      {
        login: 'aluno',
        pwd: '81dc9bdb52d04dc20036dbd8313ed055', // 1234
        grupo: 'ALUNO',
        grupo_nome: 'ALUNO',
        approval_status: 'APPROVED',
        approved_by: 'gestor',
        approved_at: new Date('2026-03-17 11:53:31'),
        created_at: new Date('2026-03-17 11:51:05'),
        updated_at: null,
        perfil: {
          nome: 'Fabio Borges',
          email: 'abc@abc.pt',
          telefone: '3189898982',
          morada: 'avenida 2',
        },
      },
    ];

    await db.collection('users').insertMany(users);
    console.log(`✓ ${users.length} utilizadores inseridos`);

    // ========== CURSOS ==========
    console.log('📝 A inserir cursos...');
    const cursos = [
      {
        _id: 1,
        nome: 'Desenvolvimento Web e Multimédia',
        descricao: 'O Curso de Desenvolvimento Web e Multimédia ensina a criar websites modernos e conteúdos digitais interativos. Os alunos aprendem tecnologias essenciais como HTML, CSS e JavaScript, além de ferramentas de design e produção multimédia. Ao longo do curso, desenvolvem projetos práticos que combinam programação, criatividade e design, preparando-os para trabalhar na área do desenvolvimento web e da criação de conteúdos digitais.',
        submetido_por: 'gestor',
        submetido_em: new Date('2026-03-17 19:24:22'),
        created_at: new Date('2026-03-17 19:24:22'),
      },
      {
        _id: 2,
        nome: 'Comércio Eletrónico',
        descricao: 'O Curso de Comércio Eletrónico prepara os participantes para criar e gerir negócios online de forma eficaz. Ao longo da formação, são abordados os principais conceitos do e-commerce, incluindo criação de lojas virtuais, gestão de produtos, métodos de pagamento, logística e estratégias de marketing digital. No final, os formandos estarão aptos a desenvolver e administrar uma loja online, aumentando a presença e as vendas no ambiente digital.',
        submetido_por: 'gestor',
        submetido_em: new Date('2026-03-17 19:24:22'),
        created_at: new Date('2026-03-17 19:24:22'),
      },
      {
        _id: 3,
        nome: 'Redes de Computadores',
        descricao: 'O Curso de Redes de Computadores ensina os fundamentos da comunicação entre sistemas e dispositivos numa rede. Os alunos aprendem a configurar, gerir e proteger redes informáticas, explorando conceitos como endereçamento IP, protocolos de rede, segurança e administração de sistemas. A formação inclui atividades práticas que preparam os participantes para trabalhar na instalação e manutenção de infraestruturas de rede.',
        submetido_por: 'gestor',
        submetido_em: new Date('2026-03-17 19:24:22'),
        created_at: new Date('2026-03-17 19:24:22'),
      },
      {
        _id: 6,
        nome: 'Engenharia de Software',
        descricao: 'O curso de Engenharia de Software prepara os estudantes para analisar, projetar, desenvolver e manter aplicações com qualidade. Inclui práticas de arquitetura, testes, controlo de versões e trabalho colaborativo em equipa. No final, os alunos ficam aptos a construir soluções robustas para contextos empresariais.',
        submetido_por: 'gestor',
        submetido_em: new Date('2026-03-17 19:24:22'),
        created_at: new Date('2026-03-17 19:24:22'),
      },
      {
        _id: 7,
        nome: 'Análise de Dados',
        descricao: 'O curso de Análise de Dados desenvolve competências em recolha, limpeza, exploração e interpretação de dados. Abrange estatística aplicada, bases de dados e visualização para apoiar a tomada de decisão. A formação combina fundamentos técnicos com projetos práticos orientados a problemas reais.',
        submetido_por: 'gestor',
        submetido_em: new Date('2026-03-17 19:24:22'),
        created_at: new Date('2026-03-17 19:24:22'),
      },
      {
        _id: 8,
        nome: 'Administração de Sistemas e Redes',
        descricao: 'O curso de Administração de Sistemas e Redes foca-se na configuração, monitorização e proteção de infraestruturas tecnológicas. Os estudantes aprendem a gerir sistemas operativos, serviços de rede, segurança e continuidade operacional. O percurso privilegia uma abordagem prática para ambientes profissionais.',
        submetido_por: 'gestor',
        submetido_em: new Date('2026-03-17 19:24:22'),
        created_at: new Date('2026-03-17 19:24:22'),
      },
      {
        _id: 9,
        nome: 'Cibersegurança e Auditoria de Sistemas',
        descricao: 'O curso de Cibersegurança e Auditoria de Sistemas prepara profissionais para proteger infraestruturas tecnológicas, identificar vulnerabilidades e responder a incidentes de segurança. A formação inclui práticas de monitorização, análise de riscos, conformidade e auditoria técnica em ambientes reais.',
        submetido_por: 'gestor',
        submetido_em: new Date('2026-03-17 19:24:22'),
        created_at: new Date('2026-03-17 19:24:22'),
      },
      {
        _id: 10,
        nome: 'Inteligência Artificial e Ciência de Dados',
        descricao: 'O curso de Inteligência Artificial e Ciência de Dados combina programação, matemática e estatística para desenvolver soluções baseadas em dados. Os estudantes aprendem a construir modelos preditivos, interpretar resultados e aplicar técnicas de aprendizagem automática em contextos empresariais e científicos.',
        submetido_por: 'gestor',
        submetido_em: new Date('2026-03-17 19:24:22'),
        created_at: new Date('2026-03-17 19:24:22'),
      },
      {
        _id: 11,
        nome: 'Gestão de Projetos Digitais',
        descricao: 'O curso de Gestão de Projetos Digitais foca-se no planeamento, coordenação e entrega de produtos tecnológicos com qualidade. Abrange metodologias ágeis, análise de requisitos, comunicação com stakeholders e gestão de equipas multidisciplinares para garantir resultados sustentáveis.',
        submetido_por: 'gestor',
        submetido_em: new Date('2026-03-17 19:24:22'),
        created_at: new Date('2026-03-17 19:24:22'),
      },
    ];

    await db.collection('cursos').insertMany(cursos);
    console.log(`✓ ${cursos.length} cursos inseridos`);

    // ========== DISCIPLINAS ==========
    console.log('📝 A inserir disciplinas...');
    const disciplinas = [
      { _id: 1, nome: 'Matemática', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 2, nome: 'Programação Web I', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 3, nome: 'Linguagens de Programação', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 4, nome: 'Português', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 9, nome: 'Programação Web II', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 10, nome: 'Bases de Dados', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 11, nome: 'Segurança Informática', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 12, nome: 'Estatística Aplicada', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 13, nome: 'Engenharia de Software', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 14, nome: 'Sistemas Operativos', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 15, nome: 'Redes Avançadas', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 16, nome: 'Visualização de Dados', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 17, nome: 'Arquitetura de Computadores', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 18, nome: 'Desenvolvimento de APIs', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 19, nome: 'UX e Design de Interfaces', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 20, nome: 'Computação em Nuvem', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 21, nome: 'Administração de Bases de Dados', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 22, nome: 'Ética e Deontologia Profissional', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 23, nome: 'Aprendizagem Automática', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 24, nome: 'Gestão de Projetos de Software', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
      { _id: 25, nome: 'Marketing Digital', submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:22:13'), created_at: new Date('2026-03-17 19:22:13') },
    ];

    await db.collection('disciplinas').insertMany(disciplinas);
    console.log(`✓ ${disciplinas.length} disciplinas inseridas`);

    // ========== PLANO DE ESTUDOS ==========
    console.log('📝 A inserir plano de estudos...');
    const planoEstudos = [
      { curso_id: 1, disciplina_id: 1, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 2, disciplina_id: 3, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 2, disciplina_id: 4, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 6, disciplina_id: 10, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 6, disciplina_id: 13, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 7, disciplina_id: 10, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 7, disciplina_id: 12, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 7, disciplina_id: 16, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 8, disciplina_id: 11, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 8, disciplina_id: 14, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 8, disciplina_id: 15, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 6, disciplina_id: 1, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 6, disciplina_id: 3, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 6, disciplina_id: 9, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 7, disciplina_id: 1, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 7, disciplina_id: 4, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 8, disciplina_id: 1, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 1, disciplina_id: 2, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 1, disciplina_id: 9, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 1, disciplina_id: 10, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 1, disciplina_id: 19, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 1, disciplina_id: 18, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 2, disciplina_id: 2, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 2, disciplina_id: 9, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 2, disciplina_id: 10, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 2, disciplina_id: 25, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 2, disciplina_id: 19, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 3, disciplina_id: 14, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 3, disciplina_id: 15, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 3, disciplina_id: 11, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 3, disciplina_id: 20, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 3, disciplina_id: 17, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 6, disciplina_id: 18, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 6, disciplina_id: 24, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 6, disciplina_id: 21, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 6, disciplina_id: 22, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 7, disciplina_id: 23, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 7, disciplina_id: 21, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 7, disciplina_id: 18, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 8, disciplina_id: 20, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 8, disciplina_id: 17, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 8, disciplina_id: 21, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 9, disciplina_id: 11, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 9, disciplina_id: 15, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 9, disciplina_id: 14, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 9, disciplina_id: 20, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 9, disciplina_id: 22, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 10, disciplina_id: 1, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 10, disciplina_id: 12, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 10, disciplina_id: 10, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 10, disciplina_id: 16, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 10, disciplina_id: 23, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 10, disciplina_id: 21, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 11, disciplina_id: 4, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 11, disciplina_id: 25, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 11, disciplina_id: 19, semestre: 2, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 11, disciplina_id: 24, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 11, disciplina_id: 18, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
      { curso_id: 11, disciplina_id: 22, semestre: 1, submetido_por: 'gestor', submetido_em: new Date('2026-03-17 19:21:52') },
    ];

    await db.collection('plano_estudos').insertMany(planoEstudos);
    console.log(`✓ ${planoEstudos.length} registos de plano de estudos inseridos`);

    // ========== MATRICULAS ==========
    console.log('📝 A inserir matrículas...');
    const matriculas = [
      {
        login: 'aluno',
        curso_id: 2,
        status: 'APPROVED',
        approved_by: 'gestor',
        approved_at: new Date('2026-03-17 11:57:04'),
        created_at: new Date('2026-03-17'),
      },
      {
        login: 'aluno',
        curso_id: 3,
        status: 'APPROVED',
        approved_by: 'gestor',
        approved_at: new Date('2026-03-17 11:54:00'),
        created_at: new Date('2026-03-17'),
      },
      {
        login: 'aluno1',
        curso_id: 2,
        status: 'APPROVED',
        approved_by: 'gestor',
        approved_at: new Date('2026-03-17 11:50:17'),
        created_at: new Date('2026-03-17'),
      },
      {
        login: 'aluno1',
        curso_id: 8,
        status: 'APPROVED',
        approved_by: 'gestor',
        approved_at: new Date('2026-03-17 22:03:14'),
        created_at: new Date('2026-03-17'),
      },
    ];

    await db.collection('matriculas').insertMany(matriculas);
    console.log(`✓ ${matriculas.length} matrículas inseridas`);

    // ========== PAUTAS ==========
    console.log('📝 A inserir pautas...');
    const pautas = [
      {
        _id: 24,
        curso_id: 2,
        ano_letivo: '2025/2026',
        semestre: 1,
        epoca: 'Normal',
        tipo_avaliacao: 'Continua',
        criado_por: 'func',
        criado_em: new Date('2026-03-14 19:08:51'),
      },
      {
        _id: 25,
        curso_id: 2,
        ano_letivo: '2025/2026',
        semestre: 1,
        epoca: 'Normal',
        tipo_avaliacao: 'Exame',
        criado_por: 'func',
        criado_em: new Date('2026-03-17 11:15:06'),
      },
      {
        _id: 26,
        curso_id: 2,
        ano_letivo: '2025/2026',
        semestre: 2,
        epoca: 'Normal',
        tipo_avaliacao: 'Exame',
        criado_por: 'func',
        criado_em: new Date('2026-03-17 11:15:52'),
      },
    ];

    await db.collection('pautas').insertMany(pautas);
    console.log(`✓ ${pautas.length} pautas inseridas`);

    // ========== PAUTA NOTAS ==========
    console.log('📝 A inserir notas...');
    const pautaNotas = [
      { pauta_id: 24, login: 'aluno', nota: null, observacao: null, registado_por: null, registado_em: null },
      { pauta_id: 24, login: 'aluno1', nota: null, observacao: null, registado_por: null, registado_em: null },
      { pauta_id: 25, login: 'aluno', nota: null, observacao: null, registado_por: null, registado_em: null },
      { pauta_id: 25, login: 'aluno1', nota: null, observacao: null, registado_por: null, registado_em: null },
      { pauta_id: 26, login: 'aluno', nota: null, observacao: null, registado_por: null, registado_em: null },
      { pauta_id: 26, login: 'aluno1', nota: null, observacao: null, registado_por: null, registado_em: null },
    ];

    await db.collection('pauta_notas').insertMany(pautaNotas);
    console.log(`✓ ${pautaNotas.length} notas inseridas`);

    console.log('\n✓ Base de dados preenchida com sucesso!');
    console.log('\n📋 Resumo:');
    console.log(`  - ${users.length} utilizadores`);
    console.log(`  - ${cursos.length} cursos`);
    console.log(`  - ${disciplinas.length} disciplinas`);
    console.log(`  - ${planoEstudos.length} registos de plano de estudos`);
    console.log(`  - ${matriculas.length} matrículas`);
    console.log(`  - ${pautas.length} pautas`);
    console.log(`  - ${pautaNotas.length} notas`);

    console.log('\n🔐 Passwords padrão (MD5):');
    console.log('  - "gestor" password: admin');
    console.log('  - "aluno", "aluno1", "func" password: 1234');

    await closeDB();
  } catch (error) {
    console.error('✗ Erro ao popular a base de dados:', error);
    await closeDB();
    process.exit(1);
  }
};

seedData();
