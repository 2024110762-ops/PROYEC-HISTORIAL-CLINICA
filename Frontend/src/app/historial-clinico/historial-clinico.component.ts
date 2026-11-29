import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { Observable, catchError, forkJoin, of } from 'rxjs';

import {
  Consulta,
  Especialidad,
  EstudioImagen,
  Medico,
  Medicamento,
  Paciente,
  RecetaElectronica,
  ResultadoLaboratorio,
  Sede,
} from '../modelo';
import { ApiService, UrlArchivo as UrlArchivoComun } from '../service/api.service';
import { AuthService } from '../service/auth.service';

type CategoriaHistorial = 'Consulta' | 'Receta' | 'Laboratorio' | 'Imagen';

type EventoHistorial = {
  id: string;
  fecha: string | null;
  categoria: CategoriaHistorial;
  titulo: string;
  detalle: string;
  icono: string;
  severidad: 'info' | 'success' | 'warn' | 'secondary' | 'contrast';
  imagen: string | null;
  archivo: string | null;
};

@Component({
  selector: 'app-historial-clinico',
  standalone: true,
  imports: [CommonModule, ButtonModule, InputTextModule],
  templateUrl: './historial-clinico.component.html',
  styles: [
    `
      .hce-paciente-cabecera {
        display: flex;
        align-items: center;
        gap: 0.85rem;
        padding: 0.9rem 1rem;
        margin-bottom: 1rem;
        border: 1px solid #e2e8f0;
        border-left: 3px solid #0f766e;
        border-radius: 10px;
        background: #fff;
      }

      .hce-paciente-cabecera h2 {
        margin: 0;
        color: #0f172a;
        font-size: 1.1rem;
        font-weight: 700;
      }

      .hce-paciente-cabecera p {
        margin: 0.25rem 0 0;
        color: #64748b;
        font-size: 0.875rem;
      }

      .hce-avatar,
      .hce-avatar img {
        width: 44px;
        height: 44px;
        flex: 0 0 44px;
        border-radius: 50%;
        object-fit: cover;
      }

      .hce-avatar {
        display: grid;
        place-items: center;
        border: 1px solid #e2e8f0;
        background: #f8fafc;
        color: #64748b;
        font-size: 1.1rem;
      }

      .hce-resumen {
        display: flex;
        flex-wrap: wrap;
        gap: 0.6rem;
        margin-bottom: 1rem;
      }

      .hce-resumen article {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        padding: 0.4rem 0.7rem;
        border: 1px solid #e2e8f0;
        border-radius: 6px;
        background: #f8fafc;
      }

      .hce-resumen span {
        color: #64748b;
        font-size: 0.72rem;
        letter-spacing: 0.03em;
        text-transform: uppercase;
      }

      .hce-resumen strong {
        color: #0f172a;
        font-size: 0.875rem;
      }

      .hce-listado {
        overflow: hidden;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        background: #fff;
      }

      .hce-cabecera-listado,
      .hce-fila {
        display: grid;
        grid-template-columns: 120px 120px 1fr 1.25rem;
        align-items: center;
        gap: 1rem;
        padding: 0.7rem 1rem;
      }

      .hce-cabecera-listado {
        border-bottom: 1px solid #e2e8f0;
        background: #f1f5f9;
        color: #475569;
        font-size: 0.75rem;
        font-weight: 700;
        letter-spacing: 0.05em;
        text-transform: uppercase;
      }

      .hce-fila {
        width: 100%;
        border: 0;
        border-bottom: 1px solid #e2e8f0;
        background: #fff;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }

      .hce-fila:hover,
      .hce-fila-abierta {
        background: #f8fafc;
      }

      .hce-fila:focus-visible {
        outline: 2px solid rgba(15, 118, 110, 0.45);
        outline-offset: -2px;
      }

      .hce-fila:last-child {
        border-bottom: 0;
      }

      .hce-fila-fecha {
        color: #64748b;
        font-size: 0.875rem;
        white-space: nowrap;
      }

      .hce-fila-titulo {
        overflow: hidden;
        color: #0f172a;
        font-size: 0.9rem;
        font-weight: 600;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .hce-fila-detalle {
        overflow: hidden;
        color: #64748b;
        font-size: 0.75rem;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .hce-badge {
        display: inline-flex;
        justify-content: center;
        padding: 0.25rem 0.6rem;
        border: 1px solid #e2e8f0;
        border-radius: 5px;
        background: #f8fafc;
        color: #475569;
        font-size: 0.75rem;
        font-weight: 600;
        letter-spacing: 0.02em;
      }

      .hce-fila-icono {
        color: #94a3b8;
        font-size: 0.75rem;
        transition: transform 0.15s ease;
      }

      .hce-fila-abierta .hce-fila-icono {
        transform: rotate(90deg);
      }

      .hce-detalle {
        padding: 0.9rem 1rem 1rem;
        border-bottom: 1px solid #e2e8f0;
        background: #f8fafc;
      }

      .hce-detalle p {
        margin: 0;
        color: #334155;
        font-size: 0.875rem;
        white-space: pre-line;
      }

      .hce-detalle-imagen {
        display: block;
        max-width: 100%;
        max-height: 180px;
        margin-top: 0.5rem;
        border-radius: 6px;
        object-fit: contain;
      }

      .hce-detalle-archivo {
        display: inline-block;
        margin-top: 0.5rem;
        color: #0f766e;
        font-size: 0.78rem;
        font-weight: 600;
      }

      @media (max-width: 700px) {
        .hce-cabecera-listado,
        .hce-fila {
          grid-template-columns: 90px 90px 1fr 1.1rem;
          gap: 0.5rem;
          padding-right: 0.6rem;
          padding-left: 0.6rem;
        }
      }
    `,
  ],
})
export class HistorialClinicoComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly autenticacion = inject(AuthService);

  readonly perfil = this.autenticacion.getPerfil();
  readonly esPaciente = computed(() => this.perfil()?.rol === 'PACIENTE');
  readonly cargando = signal(true);
  readonly codigoPaciente = signal('');
  readonly filtroCategoria = signal('Todas');
  readonly busquedaTexto = signal('');
  readonly eventoExpandido = signal<string | null>(null);
  readonly categorias = ['Todas', 'Consulta', 'Receta', 'Laboratorio', 'Imagen'];

  readonly pacientes = signal<Paciente[]>([]);
  readonly consultas = signal<Consulta[]>([]);
  readonly recetas = signal<RecetaElectronica[]>([]);
  readonly resultados = signal<ResultadoLaboratorio[]>([]);
  readonly estudios = signal<EstudioImagen[]>([]);
  readonly medicos = signal<Medico[]>([]);
  readonly especialidades = signal<Especialidad[]>([]);
  readonly sedes = signal<Sede[]>([]);
  readonly medicamentos = signal<Medicamento[]>([]);

  readonly paciente = computed(
    () => this.pacientes().find((item) => item.codigo_historia === this.codigoPaciente()) ?? null,
  );

  readonly eventos = computed(() => {
    const paciente = this.paciente();
    if (!paciente) {
      return [];
    }
    const lista: EventoHistorial[] = [];

    this.consultas()
      .filter((item) => item.paciente === paciente.id)
      .forEach((consulta) =>
        lista.push({
          id: `consulta-${consulta.id}`,
          fecha: consulta.fecha_hora,
          categoria: 'Consulta',
          titulo: consulta.motivo || 'Consulta clínica',
          detalle: [
            this.NombreEspecialidad(consulta.especialidad),
            this.NombreMedico(consulta.medico),
            this.NombreSede(consulta.sede),
            consulta.diagnostico,
          ]
            .filter(Boolean)
            .join(' · '),
          icono: 'pi pi-calendar',
          severidad: 'info',
          imagen: null,
          archivo: null,
        }),
      );

    this.recetas()
      .filter((item) => item.paciente === paciente.id)
      .forEach((receta) => {
        const medicamentos = (receta.detalles ?? [])
          .map((detalle) => `${this.NombreMedicamento(detalle.medicamento)} ${detalle.dosis ?? ''}`.trim())
          .filter(Boolean)
          .join(', ');
        lista.push({
          id: `receta-${receta.id}`,
          fecha: receta.fecha_emision,
          categoria: 'Receta',
          titulo: `Receta · ${receta.diagnostico || 'Sin diagnóstico'}`,
          detalle: [medicamentos, receta.indicaciones, receta.estado].filter(Boolean).join(' · '),
          icono: 'pi pi-file',
          severidad: 'success',
          imagen: null,
          archivo: null,
        });
      });

    this.resultados()
      .filter((item) => item.paciente === paciente.id)
      .forEach((resultado) =>
        lista.push({
          id: `resultado-${resultado.id}`,
          fecha: resultado.fecha_resultado ?? resultado.fecha_toma,
          categoria: 'Laboratorio',
          titulo: resultado.tipo_prueba,
          detalle: [
            resultado.laboratorio,
            resultado.estado,
            `${resultado.valores ?? ''} ${resultado.unidad ?? ''}`.trim(),
            resultado.interpretacion,
          ]
            .filter(Boolean)
            .join(' · '),
          icono: 'pi pi-flask',
          severidad: 'warn',
          imagen: null,
          archivo: resultado.archivo,
        }),
      );

    this.estudios()
      .filter((item) => item.paciente === paciente.id)
      .forEach((estudio) =>
        lista.push({
          id: `imagen-${estudio.id}`,
          fecha: estudio.fecha_estudio,
          categoria: 'Imagen',
          titulo: estudio.tipo_estudio,
          detalle: [estudio.modalidad, estudio.informe, estudio.proveedor].filter(Boolean).join(' · '),
          icono: 'pi pi-image',
          severidad: 'secondary',
          imagen: estudio.imagen,
          archivo: estudio.archivo,
        }),
      );

    const texto = this.busquedaTexto().trim().toLowerCase();
    return lista
      .filter((item) => this.filtroCategoria() === 'Todas' || item.categoria === this.filtroCategoria())
      .filter((item) => !texto || `${item.titulo} ${item.detalle}`.toLowerCase().includes(texto))
      .sort((a, b) => this.Tiempo(b.fecha) - this.Tiempo(a.fecha));
  });

  readonly resumen = computed(() => {
    const lista = this.eventos();
    return {
      consultas: lista.filter((item) => item.categoria === 'Consulta').length,
      recetas: lista.filter((item) => item.categoria === 'Receta').length,
      laboratorio: lista.filter((item) => item.categoria === 'Laboratorio').length,
      imagenes: lista.filter((item) => item.categoria === 'Imagen').length,
    };
  });

  ngOnInit(): void {
    this.cargando.set(true);
    forkJoin({
      pacientes: this.Seguro(this.api.GetPacientes(), [] as Paciente[]),
      consultas: this.Seguro(this.api.GetConsultas(), [] as Consulta[]),
      recetas: this.Seguro(this.api.GetRecetas(), [] as RecetaElectronica[]),
      resultados: this.Seguro(this.api.GetResultadosLaboratorio(), [] as ResultadoLaboratorio[]),
      estudios: this.Seguro(this.api.GetEstudiosImagen(), [] as EstudioImagen[]),
      medicos: this.Seguro(this.api.GetMedicos(), [] as Medico[]),
      especialidades: this.Seguro(this.api.GetEspecialidades(), [] as Especialidad[]),
      sedes: this.Seguro(this.api.GetSedes(), [] as Sede[]),
      medicamentos: this.Seguro(this.api.GetMedicamentos(), [] as Medicamento[]),
    }).subscribe({
      next: (datos) => {
        this.pacientes.set(datos.pacientes);
        this.consultas.set(datos.consultas);
        this.recetas.set(datos.recetas);
        this.resultados.set(datos.resultados);
        this.estudios.set(datos.estudios);
        this.medicos.set(datos.medicos);
        this.especialidades.set(datos.especialidades);
        this.sedes.set(datos.sedes);
        this.medicamentos.set(datos.medicamentos);
        const codigoPerfil = this.esPaciente() ? this.perfil()?.codigo ?? '' : '';
        const codigo = datos.pacientes.some((item) => item.codigo_historia === codigoPerfil)
          ? codigoPerfil
          : datos.pacientes[0]?.codigo_historia ?? '';
        this.codigoPaciente.set(codigo);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  private Seguro<T>(peticion: Observable<T[]>, alternativa: T[]): Observable<T[]> {
    return peticion.pipe(
      catchError(() => {
        return of(alternativa);
      }),
    );
  }

  UrlArchivo(valor: string | null | undefined): string {
    return UrlArchivoComun(valor);
  }

  Tiempo(valor: string | null): number {
    if (!valor) {
      return 0;
    }
    const fecha = new Date(valor);
    return Number.isNaN(fecha.getTime()) ? 0 : fecha.getTime();
  }

  NombreEspecialidad(id: number): string {
    return this.especialidades().find((item) => item.id === id)?.nombre ?? '';
  }

  NombreMedico(id: number): string {
    const medico = this.medicos().find((item) => item.id === id);
    return medico ? `${medico.nombres} ${medico.apellidos}`.trim() : '';
  }

  NombreSede(id: number): string {
    return this.sedes().find((item) => item.id === id)?.nombre ?? '';
  }

  NombreMedicamento(id: number): string {
    return this.medicamentos().find((item) => item.id === id)?.nombre ?? 'Medicamento';
  }

  SeleccionarPaciente(evento: Event): void {
    this.codigoPaciente.set((evento.target as HTMLInputElement).value);
  }

  FiltrarCategoria(evento: Event): void {
    this.filtroCategoria.set((evento.target as HTMLInputElement).value);
  }

  Buscar(evento: Event): void {
    this.busquedaTexto.set((evento.target as HTMLInputElement).value);
  }

  AlternarEvento(id: string): void {
    this.eventoExpandido.set(this.eventoExpandido() === id ? null : id);
  }

  Recargar(): void {
    this.ngOnInit();
  }
}
