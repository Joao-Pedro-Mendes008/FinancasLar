import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface Integrante {
  nome: string;
  funcao: string;
  iniciais: string;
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
      funcao: 'Documentação e Levantamento de Requisitos',
      iniciais: 'MX',
    },
    {
      nome: 'Ennzo',
      funcao: 'Documentação e Levantamento de Requisitos',
      iniciais: 'EN',
    },
    {
      nome: 'Matheus Barros',
      funcao: 'Design e Frontend',
      iniciais: 'MB',
    },
    {
      nome: 'Gabriel',
      funcao: 'Banco de Dados',
      iniciais: 'GB',
    },
    {
      nome: 'João Pedro Mendes Fernandes',
      funcao: 'Backend, Integração do Frontend com Backend',
      iniciais: 'JP',
    },
  ];
}
