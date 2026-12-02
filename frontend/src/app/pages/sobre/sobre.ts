import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface Integrante {
  nome: string;
  area: string;
  descricao: string;
}

@Component({
  selector: 'app-sobre',
  imports: [RouterLink],
  templateUrl: './sobre.html',
  styleUrl: './sobre.scss',
})
export class Sobre {
  readonly integrantes: Integrante[] = [
    {
      nome: 'Maxwell',
      area: 'Documentação e Levantamento de Requisitos',
      descricao:
        'Conduziu o levantamento do que a aplicação precisa fazer e registrou esses pontos na documentação do projeto, servindo de referência para as demais frentes.',
    },
    {
      nome: 'Ennzo',
      area: 'Documentação e Levantamento de Requisitos',
      descricao:
        'Atuou junto ao Maxwell na definição dos requisitos e na escrita da documentação, mantendo o escopo do sistema coerente com o que foi combinado.',
    },
    {
      nome: 'Matheus Barros',
      area: 'Design e Frontend',
      descricao:
        'Definiu a identidade visual, a paleta de cores e a organização das telas, e implementou a interface em Angular.',
    },
    {
      nome: 'Gabriel',
      area: 'Banco de Dados',
      descricao:
        'Modelou as tabelas de usuários, transações e alertas de mercado no PostgreSQL e as relações entre elas.',
    },
    {
      nome: 'João Pedro Mendes Fernandes',
      area: 'Backend, Integração do Frontend com Backend',
      descricao:
        'Desenvolveu a API em Spring Boot, a autenticação por token e a integração das telas com o servidor.',
    },
  ];
}
