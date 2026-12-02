import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Sobre } from './sobre';

describe('Sobre', () => {
  let component: Sobre;
  let fixture: ComponentFixture<Sobre>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Sobre],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Sobre);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should list all five team members without card containers', () => {
    const names = component.integrantes.map((i) => i.nome);
    expect(names).toEqual([
      'Maxwell',
      'Ennzo',
      'Matheus Barros',
      'Gabriel',
      'João Pedro Mendes Fernandes',
    ]);
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('.integrante').length).toBe(5);
    expect(root.querySelector('.card')).toBeNull();
  });
});
