import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';

import { EstudioImagen, Paciente } from '../modelo';
import {
  ApiService,
  DetalleError as DetalleErrorComun,
  UrlArchivo as UrlArchivoComun,
} from '../service/api.service';
import { AuthService } from '../service/auth.service';

@Component({
  selector: 'app-estudios-imagen',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    TagModule,
    ToastModule,
  ],
  providers: [MessageService],
  templateUrl: './estudios-imagen.component.html',
  styles: [
    `
      .hce-tarjeta {
        display: flex;
        flex-direction: column;
        gap: 0.45rem;
      }

      .hce-imagen-estudio {
        width: 100%;
        height: 180px;
        object-fit: cover;
        border-radius: 8px;
        background: #e2e8f0;
      }

      .hce-sin-imagen {
        display: grid;
        place-items: center;
        height: 180px;
        border-radius: 8px;
        background: #e2e8f0;
        color: #64748b;
        font-size: 0.875rem;
      }

      .hce-paciente-estudio {
        margin: 0;
        color: #64748b;
        font-size: 0.8rem;
      }

      .hce-acciones-estudio {
        display: flex;
        flex-wrap: wrap;
        gap: 0.35rem;
        margin-top: auto;
        padding-top: 0.35rem;
      }

      .hce-imagen-visor {
        display: block;
        max-width: 100%;
        max-height: 420px;
        margin: 1rem auto 0;
        border-radius: 8px;
        object-fit: contain;
      }

      .hce-archivo-visor {
        margin-top: 1rem;
      }

      .hce-archivo-nombre {
        display: block;
        margin-top: 0.3rem;
        color: #64748b;
        font-size: 0.78rem;
        overflow-wrap: anywhere;
      }
    `,
  ],
})
export class EstudiosImagenComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly autenticacion = inject(AuthService);
  private readonly mensajeria = inject(MessageService);
  private readonly constructorFormulario = inject(FormBuilder);

  readonly estudios = signal<EstudioImagen[]>([]);
  readonly pacientes = signal<Paciente[]>([]);
  readonly estudioSeleccionado = signal<EstudioImagen | null>(null);
  readonly estudioEditando = signal<EstudioImagen | null>(null);
  readonly visorVisible = signal(false);
  readonly formularioVisible = signal(false);
  readonly sincronizando = signal(false);
  readonly guardando = signal(false);
  readonly imagenSeleccionada = signal<File | null>(null);
  readonly archivoSeleccionado = signal<File | null>(null);
  readonly filtroTexto = signal('');

  readonly puedeSincronizar = this.autenticacion.tieneRol('ADMIN', 'IMAGEN');
  readonly puedeGestionar = this.autenticacion.tieneRol('ADMIN', 'IMAGEN', 'MEDICO');

  readonly tiposEstudio = [
    'Ecografía abdominal',
    'Ecografía obstétrica',
    'Ecografía renal',
    'Ecocardiograma',
    'Electrocardiograma (ECG)',
    'Radiografía de tórax',
    'Radiografía de extremidades',
    'Tomografía computarizada',
    'Resonancia magnética',
    'Mamografía',
    'Doppler vascular',
  ];
  readonly modalidades = ['ECO', 'ECG', 'RX', 'TC', 'RM', 'MG', 'USG', 'OTRO'];

  readonly formulario = this.constructorFormulario.nonNullable.group({
    paciente: ['', Validators.required],
    tipo_estudio: ['', Validators.required],
    modalidad: ['', Validators.required],
    fecha_estudio: [''],
    informe: [''],
    codigo_externo: [''],
    proveedor: [''],
  });

  UrlArchivo(valor: string | null | undefined): string {
    return UrlArchivoComun(valor);
  }

  readonly urlImagen = computed(() => UrlArchivoComun(this.estudioSeleccionado()?.imagen));
  readonly urlArchivo = computed(() => UrlArchivoComun(this.estudioSeleccionado()?.archivo));

  readonly estudiosFiltrados = computed(() => {
    const texto = this.filtroTexto().trim().toLowerCase();
    if (!texto) {
      return this.estudios();
    }
    return this.estudios().filter((estudio) =>
      `${estudio.tipo_estudio} ${estudio.modalidad} ${estudio.informe}`.toLowerCase().includes(texto),
    );
  });

  ngOnInit(): void {
    this.GetEstudiosImagen();
    if (this.puedeGestionar) {
      this.api.GetPacientes().subscribe({
        next: (lista) => this.pacientes.set(lista),
        error: (fallo: HttpErrorResponse) =>
          this.mensajeria.add({
            severity: 'error',
            summary: 'Error',
            detail: DetalleErrorComun(fallo, 'cargar los pacientes'),
          }),
      });
    }
  }

  GetEstudiosImagen(): void {
    this.api.GetEstudiosImagen().subscribe({
      next: (lista) => this.estudios.set(lista),
      error: (fallo: HttpErrorResponse) =>
        this.mensajeria.add({
          severity: 'error',
          summary: 'Error',
          detail: DetalleErrorComun(fallo, 'cargar los estudios'),
        }),
    });
  }

  NombrePaciente(estudio: EstudioImagen): string {
    const paciente = this.pacientes().find((item) => item.id === estudio.paciente);
    if (!paciente) {
      return `Paciente #${estudio.paciente}`;
    }
    return `${paciente.codigo_historia} · ${paciente.nombres} ${paciente.apellidos}`;
  }

  AbrirNuevo(): void {
    this.estudioEditando.set(null);
    this.imagenSeleccionada.set(null);
    this.archivoSeleccionado.set(null);
    this.formulario.reset({ modalidad: 'ECO' });
    this.formularioVisible.set(true);
  }

  AbrirEditar(estudio: EstudioImagen): void {
    this.estudioEditando.set(estudio);
    this.imagenSeleccionada.set(null);
    this.archivoSeleccionado.set(null);
    this.formulario.patchValue({
      paciente: String(estudio.paciente),
      tipo_estudio: estudio.tipo_estudio,
      modalidad: estudio.modalidad,
      fecha_estudio: this.ParaFechaLocal(estudio.fecha_estudio),
      informe: estudio.informe,
      codigo_externo: estudio.codigo_externo ?? '',
      proveedor: estudio.proveedor ?? '',
    });
    this.formularioVisible.set(true);
  }

  ParaFechaLocal(valor: string | null): string {
    if (!valor) {
      return '';
    }
    const fecha = new Date(valor);
    if (Number.isNaN(fecha.getTime())) {
      return '';
    }
    const ajuste = fecha.getTimezoneOffset() * 60000;
    return new Date(fecha.getTime() - ajuste).toISOString().slice(0, 16);
  }

  SeleccionarImagen(evento: Event): void {
    this.imagenSeleccionada.set((evento.target as HTMLInputElement).files?.item(0) ?? null);
  }

  SeleccionarArchivo(evento: Event): void {
    this.archivoSeleccionado.set((evento.target as HTMLInputElement).files?.item(0) ?? null);
  }

  GuardarEstudio(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const datos = new FormData();
    Object.entries(this.formulario.getRawValue()).forEach(([clave, valor]) => {
      if (valor) {
        datos.append(clave, String(valor));
      }
    });
    datos.append('fuente', this.estudioEditando()?.fuente ?? 'LOCAL');
    const imagen = this.imagenSeleccionada();
    if (imagen) {
      datos.append('imagen', imagen);
    }
    const archivo = this.archivoSeleccionado();
    if (archivo) {
      datos.append('archivo', archivo);
    }
    this.guardando.set(true);
    const estudio = this.estudioEditando();
    const operacion = estudio
      ? this.api.PutEstudioImagen(estudio.id, datos)
      : this.api.PostEstudioImagen(datos);
    operacion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.formularioVisible.set(false);
        this.mensajeria.add({
          severity: 'success',
          summary: 'Operación Exitosa',
          detail: estudio ? 'Estudio actualizado.' : 'Estudio registrado.',
        });
        this.GetEstudiosImagen();
      },
      error: (fallo: HttpErrorResponse) => {
        this.guardando.set(false);
        this.mensajeria.add({
          severity: 'error',
          summary: 'Error',
          detail: DetalleErrorComun(fallo, 'guardar el estudio'),
        });
      },
    });
  }

  EliminarEstudio(estudio: EstudioImagen): void {
    if (!confirm(`¿Eliminar el estudio "${estudio.tipo_estudio}"?`)) {
      return;
    }
    this.api.DeleteEstudioImagen(estudio.id).subscribe({
      next: () => {
        this.mensajeria.add({
          severity: 'success',
          summary: 'Operación Exitosa',
          detail: 'Estudio eliminado.',
        });
        this.GetEstudiosImagen();
      },
      error: (fallo: HttpErrorResponse) =>
        this.mensajeria.add({
          severity: 'error',
          summary: 'Error',
          detail: DetalleErrorComun(fallo, 'eliminar el estudio'),
        }),
    });
  }

  Ver(estudio: EstudioImagen): void {
    this.estudioSeleccionado.set(estudio);
    this.visorVisible.set(true);
  }

  Sincronizar(): void {
    this.sincronizando.set(true);
    this.api.PostSincronizarImagenes().subscribe({
      next: (respuesta) => {
        this.sincronizando.set(false);
        this.mensajeria.add({
          severity: 'success',
          summary: 'Operación Exitosa',
          detail: `${respuesta.total} estudios sincronizados.`,
        });
        this.GetEstudiosImagen();
      },
      error: (fallo: HttpErrorResponse) => {
        this.sincronizando.set(false);
        this.mensajeria.add({
          severity: 'error',
          summary: 'Error',
          detail: DetalleErrorComun(fallo, 'sincronizar los estudios'),
        });
      },
    });
  }
}
