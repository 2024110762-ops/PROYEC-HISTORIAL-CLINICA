import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';

import { AuthService } from '../service/auth.service';
import { SharedService } from '../service/shared.service';

type EnlaceNavegacion = {
  ruta: string;
  texto: string;
  icono: string;
  roles?: string[];
};

const NAVEGACION: EnlaceNavegacion[] = [
  { ruta: '/sistema/perfil', texto: 'Mi perfil', icono: 'pi pi-user-edit' },
  { ruta: '/sistema/pacientes', texto: 'Pacientes', icono: 'pi pi-users' },
  { ruta: '/sistema/historial-clinico', texto: 'Historial clínico', icono: 'pi pi-book' },
  { ruta: '/sistema/consultas', texto: 'Consultas', icono: 'pi pi-calendar' },
  {
    ruta: '/sistema/recetas',
    texto: 'Recetas',
    icono: 'pi pi-file',
    roles: ['ADMIN', 'MEDICO', 'PACIENTE', 'ADMINISTRATIVO'],
  },
  {
    ruta: '/sistema/resultados-laboratorio',
    texto: 'Laboratorio',
    icono: 'pi pi-clipboard',
    roles: ['ADMIN', 'MEDICO', 'LABORATORIO', 'IMAGEN', 'PACIENTE', 'ADMINISTRATIVO'],
  },
  {
    ruta: '/sistema/estudios-imagen',
    texto: 'Imágenes',
    icono: 'pi pi-image',
    roles: ['ADMIN', 'MEDICO', 'LABORATORIO', 'IMAGEN', 'PACIENTE', 'ADMINISTRATIVO'],
  },
  { ruta: '/sistema/auditoria', texto: 'Auditoría', icono: 'pi pi-shield', roles: ['ADMIN'] },
  { ruta: '/sistema/medicos', texto: 'Médicos', icono: 'pi pi-user' },
  { ruta: '/sistema/especialidades', texto: 'Especialidades', icono: 'pi pi-heart' },
  { ruta: '/sistema/administradores', texto: 'Administradores', icono: 'pi pi-cog', roles: ['ADMIN'] },
];

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ButtonModule, InputTextModule, MessageModule],
  templateUrl: './layout.component.html',
  styles: [
    `
      :host {
        display: block;
        height: 100vh;
        overflow: hidden;
      }

      .hce-layout {
        display: grid;
        grid-template-columns: 272px minmax(0, 1fr);
        height: 100vh;
        overflow: hidden;
        background: linear-gradient(180deg, #f8fafc 0%, #eef2f6 100%);
      }

      .hce-sidebar {
        position: sticky;
        top: 0;
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
        height: 100vh;
        min-height: 0;
        overflow-y: auto;
        padding: 1.5rem 1rem 1.25rem;
        color: #e2e8f0;
        background:
          radial-gradient(circle at 15% 0%, rgba(45, 212, 191, 0.22), transparent 55%),
          linear-gradient(180deg, #0b1220 0%, #102a3b 100%);
        border-right: 1px solid rgba(148, 163, 184, 0.16);
        box-shadow: 8px 0 28px rgba(15, 23, 42, 0.12);
      }

      .hce-marca {
        display: flex;
        align-items: center;
        gap: 0.8rem;
        padding: 0.25rem 0.5rem 1.25rem;
        border-bottom: 1px solid rgba(148, 163, 184, 0.18);
      }

      .hce-marca-logo {
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        flex: 0 0 44px;
        border-radius: 13px;
        background: linear-gradient(135deg, #2dd4bf, #0f766e);
        color: #fff;
        font-size: 1.25rem;
        box-shadow: 0 10px 20px rgba(20, 184, 166, 0.28);
      }

      .hce-marca-textos {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      .hce-marca-nombre {
        font-size: 0.98rem;
        font-weight: 700;
        letter-spacing: 0.01em;
        color: #f8fafc;
      }

      .hce-marca-subtitulo {
        margin-top: 0.2rem;
        font-size: 0.63rem;
        font-weight: 600;
        letter-spacing: 0.11em;
        text-transform: uppercase;
        color: #5eead4;
      }

      .hce-nav {
        display: flex;
        flex-direction: column;
        gap: 0.6rem;
      }

      .hce-nav-etiqueta {
        padding: 0 0.75rem;
        font-size: 0.65rem;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: #64748b;
      }

      .hce-sidebar nav {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
      }

      .hce-sidebar nav a {
        position: relative;
        display: flex;
        align-items: center;
        gap: 0.7rem;
        padding: 0.7rem 0.8rem;
        border-radius: 10px;
        color: #cbd5e1;
        font-size: 0.9rem;
        text-decoration: none;
        transition:
          background 0.18s ease,
          color 0.18s ease,
          transform 0.18s ease;
      }

      .hce-sidebar nav a i {
        width: 1.2rem;
        text-align: center;
        color: #94a3b8;
        transition: color 0.18s ease;
      }

      .hce-sidebar nav a:hover {
        background: rgba(15, 118, 110, 0.22);
        color: #fff;
        transform: translateX(2px);
      }

      .hce-sidebar nav a:hover i {
        color: #5eead4;
      }

      .hce-sidebar nav a.router-link-active {
        background: linear-gradient(90deg, rgba(20, 184, 166, 0.28), rgba(15, 118, 110, 0.1));
        color: #fff;
        font-weight: 600;
        box-shadow: inset 3px 0 #2dd4bf;
      }

      .hce-sidebar nav a.router-link-active i {
        color: #5eead4;
      }

      .hce-sidebar-pie {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        margin-top: auto;
        padding: 0.85rem 0.75rem 0;
        border-top: 1px solid rgba(148, 163, 184, 0.14);
        color: #64748b;
        font-size: 0.7rem;
        letter-spacing: 0.02em;
      }

      .hce-indicador {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #34d399;
        box-shadow: 0 0 0 4px rgba(52, 211, 153, 0.12);
      }

      .hce-principal {
        display: flex;
        flex-direction: column;
        height: 100vh;
        min-width: 0;
        min-height: 0;
        overflow: hidden;
      }

      .hce-topbar {
        position: sticky;
        top: 0;
        z-index: 10;
        flex: 0 0 auto;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 1rem;
        padding: 1rem 1.6rem;
        background: rgba(255, 255, 255, 0.92);
        border-bottom: 1px solid #e2e8f0;
        box-shadow: 0 2px 12px rgba(15, 23, 42, 0.04);
        backdrop-filter: blur(8px);
      }

      .hce-topbar-titulo {
        display: flex;
        flex-direction: column;
        min-width: 180px;
      }

      .hce-topbar-titulo-principal {
        font-size: 0.95rem;
        font-weight: 700;
        color: #0f172a;
      }

      .hce-topbar-titulo-secundario {
        font-size: 0.72rem;
        color: #64748b;
      }

      .hce-topbar input {
        max-width: 340px;
      }

      .hce-topbar .hce-espaciador {
        flex: 1 1 auto;
      }

      .hce-perfil-enlace {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        padding: 0.45rem 0.75rem;
        border-radius: 999px;
        background: #f0fdfa;
        color: #0f766e;
        font-size: 0.85rem;
        font-weight: 600;
        text-decoration: none;
      }

      .hce-perfil-enlace:hover {
        background: #ccfbf1;
      }

      .hce-contenido {
        flex: 1 1 auto;
        min-height: 0;
        padding: 1.5rem;
        overflow-y: auto;
        overscroll-behavior: contain;
      }

      @media (max-width: 900px) {
        .hce-layout {
          grid-template-columns: 1fr;
          grid-template-rows: auto minmax(0, 1fr);
        }

        .hce-sidebar {
          position: sticky;
          top: 0;
          z-index: 20;
          height: auto;
          gap: 1rem;
          overflow: visible;
          border-right: 0;
          border-bottom: 1px solid rgba(148, 163, 184, 0.16);
        }

        .hce-sidebar nav {
          flex-direction: row;
          flex-wrap: nowrap;
          overflow-x: auto;
        }

        .hce-sidebar nav a {
          flex: 0 0 auto;
        }

        .hce-sidebar-pie {
          display: none;
        }

        .hce-topbar {
          padding: 0.85rem 1rem;
        }

        .hce-topbar-titulo {
          min-width: 0;
        }
      }
    `,
  ],
})
export class LayoutComponent implements OnInit {
  private readonly autenticacion = inject(AuthService);
  private readonly compartido = inject(SharedService);
  private readonly enrutador = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

  readonly perfil = this.autenticacion.getPerfil();
  readonly enlaces = computed(() => {
    const rol = this.perfil()?.rol ?? '';
    return NAVEGACION.filter((enlace) => !enlace.roles?.length || enlace.roles.includes(rol));
  });
  readonly mensaje = signal(this.ruta.snapshot.queryParamMap.get('error') ?? '');
  readonly busquedaGlobal = signal(this.compartido.ObtenerBusqueda());

  ngOnInit(): void {
    this.ruta.queryParamMap.subscribe((parametros) => this.mensaje.set(parametros.get('error') ?? ''));
    this.compartido.busqueda.subscribe((texto) => this.busquedaGlobal.set(texto));
    if (!this.perfil()) {
      this.autenticacion.CargarPerfil().subscribe({ next: () => undefined, error: () => undefined });
    }
  }

  IconoEnlace(enlace: EnlaceNavegacion): string {
    return enlace.icono || 'pi pi-circle';
  }

  Buscar(evento: Event): void {
    const texto = (evento.target as HTMLInputElement).value;
    this.busquedaGlobal.set(texto);
    this.compartido.CambiarBusqueda(texto);
  }

  CerrarSesion(): void {
    this.autenticacion.CerrarSesion();
    this.enrutador.navigate(['/login']);
  }
}
