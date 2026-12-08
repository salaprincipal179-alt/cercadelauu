import { beforeEach, describe, expect, it } from 'vitest';
import { dataService } from '../services/dataService';
import { calculateDistanceKm, formatCurrency, maskDocumentId } from '../utils/formatters';

// Mock minimal localStorage for Vitest node environment
const storageMap = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => storageMap.get(k) ?? null,
    setItem: (k: string, v: string) => storageMap.set(k, String(v)),
    removeItem: (k: string) => storageMap.delete(k),
    clear: () => storageMap.clear(),
  },
  configurable: true,
});

describe('Cerca de la U - Flujos principales de los 3 roles', () => {
  beforeEach(() => {
    storageMap.clear();
    dataService.resetDemo();
  });

  it('calcula distancias reales con Haversine, enmascara documentos y formatea moneda local', () => {
    const dist = calculateDistanceKm(4.6408, -74.0815, 4.638194, -74.084047);
    expect(dist).toBeGreaterThan(0.2);
    expect(dist).toBeLessThan(1.0);
    expect(maskDocumentId('1020458932')).toBe('••••••8932');
    expect(formatCurrency(260, { currency_code: 'COP', currency_symbol: '$' })).toContain('COP');
  });

  it('Flujo Estudiante -> Propietario -> Confirmación de Alquiler -> Mi Residencia', async () => {
    // 1. Estudiante 2 inicia sesión y solicita habitación disponible
    const student = await dataService.login('mateo.estudiante@demo.cercadelau.app', 'Demo1234*');
    expect(student.role).toBe('student');

    const req = await dataService.createRentalRequest({
      studentId: student.id,
      residenceId: 'res-1',
      roomId: 'room-102',
      desiredMoveInDate: '2026-09-15',
      studentMessage: 'Deseo alquilar la habitación 102.',
    });
    expect(req.status).toBe('pendiente');

    // 2. Propietario 1 confirma el alquiler
    const owner = await dataService.login('carlos.propietario@demo.cercadelau.app', 'Demo1234*');
    await dataService.updateRentalRequestStatus({
      requestId: req.id,
      actorId: owner.id,
      status: 'alquiler_confirmado',
      ownerResponse: 'Bienvenido a Residencia Campus Norte.',
      conditions: 'Servicios incluidos.',
    });

    const snap = await dataService.loadSnapshot();
    const room102 = snap.rooms.find((r) => r.id === 'room-102');
    const activeRental = snap.rentals.find((rt) => rt.student_id === student.id && rt.status === 'activo');
    expect(room102?.status).toBe('ocupada');
    expect(activeRental).toBeDefined();

    // 3. Estudiante reporta una incidencia y propietario la resuelve
    const incident = await dataService.createIncident({
      studentId: student.id,
      residenceId: 'res-1',
      roomId: 'room-102',
      reportKind: 'incidencia',
      category: 'problemas_internet',
      description: 'Señal débil en la habitación 102.',
      evidences: [],
      priority: 'alta',
      isConfidential: false,
    });
    expect(incident.status).toBe('pendiente');

    const updatedInc = await dataService.updateIncident({
      incidentId: incident.id,
      actorId: owner.id,
      actorRole: 'owner',
      status: 'resuelto',
      assignedTo: owner.full_name,
      ownerResponse: 'Instalamos repetidor Wi-Fi 6 en el pasillo.',
      resolutionApplied: 'Repetidor configurado y probado.',
    });
    expect(updatedInc.status).toBe('resuelto');
  });

  it('Flujo Propietario: Inventario, Movimientos, Servicios Básicos y aislamiento de propiedad', async () => {
    const owner1 = await dataService.login('carlos.propietario@demo.cercadelau.app', 'Demo1234*');

    // Aislamiento: propietario 1 no puede editar residencia de propietario 2
    await expect(
      dataService.updateResidenceService(owner1.id, {
        residenceId: 'res-3',
        serviceType: 'agua',
        status: 'Sin suministro',
        observations: 'Intento no autorizado',
      })
    ).rejects.toThrow();

    // Inventario con movimiento y alerta de bajo inventario
    const item = await dataService.createInventoryItem(owner1.id, {
      residenceId: 'res-1',
      roomId: null,
      name: 'Bombillos LED',
      category: 'equipos_electricos',
      quantity: 3,
      minQuantity: 2,
      location: 'Depósito',
      status: 'disponible',
      observations: 'Repuestos',
    });
    const afterConsume = await dataService.recordInventoryMovement(owner1.id, {
      itemId: item.id,
      movementType: 'consumo',
      amount: 2,
      reason: 'Cambio en pasillo',
    });
    expect(afterConsume.quantity).toBe(1);
    expect(afterConsume.status).toBe('bajo_inventario');
  });

  it('Flujo Administrador General: Aprobar residencia, verificar propietario, moneda y suspender cuenta', async () => {
    const admin = await dataService.login('admin@demo.cercadelau.app', 'Admin1234*');
    expect(admin.role).toBe('admin');

    // Aprobar residencia pendiente (res-4)
    await dataService.adminReviewResidence(admin.id, 'res-4', 'approved', '', true);
    await dataService.adminVerifyOwner(admin.id, 'owner-2', true);
    await dataService.adminUpdateSettings(admin.id, { currency_code: 'COP', currency_symbol: '$' });

    // Suspender cuenta requiere justificación obligatoria
    await expect(dataService.adminSuspendUser(admin.id, 'student-2', true, '')).rejects.toThrow();
    await dataService.adminSuspendUser(admin.id, 'student-2', true, 'Incumplimiento reiterado');

    await expect(
      dataService.login('mateo.estudiante@demo.cercadelau.app', 'Demo1234*')
    ).rejects.toThrow(/suspendida/i);

    const snap = await dataService.loadSnapshot();
    expect(snap.residences.find((r) => r.id === 'res-4')?.approval_status).toBe('approved');
    expect(snap.profiles.find((p) => p.id === 'owner-2')?.is_verified).toBe(true);
    expect(snap.app_settings.currency_code).toBe('COP');
  });

  it('Flujo Planes Básico y Premium: límite en Plan Básico, pago de upgrade y activación por Administrador', async () => {
    // owner-2 tiene Plan Básico (máx 1 residencia). Ya tiene res-4 -> crear otra debe fallar hasta subir a Premium.
    const owner2 = await dataService.login('elena.propietario@demo.cercadelau.app', 'Demo1234*');
    await expect(
      dataService.saveResidence(owner2.id, {
        name: 'Residencia Extra',
        description: 'Segunda residencia',
        address: 'Calle 10 # 5',
        neighborhood: 'Centro',
        city: 'Ciudad Universitaria',
        latitude: 4.64,
        longitude: -74.07,
        gender_policy: 'mixta',
        base_price: 200,
        photos: [],
        services: {
          agua: true,
          gas: true,
          electricidad: true,
          internet: true,
          mobiliario: true,
          lavadora: false,
          cocina: true,
        },
        amenities: [],
        rules: [],
        nearest_university_id: 'uni-1',
        is_active: true,
      })
    ).rejects.toThrow(/Plan Premium/i);

    // owner-2 solicita upgrade a Plan Premium
    const subPay = await dataService.requestSubscriptionUpgrade(owner2.id, {
      planCode: 'premium',
      billingCycle: 'monthly',
      paymentMethod: 'Transferencia bancaria',
      receiptUrl: '',
      notes: 'Ref #991122',
    });
    expect(subPay.status).toBe('en_verificacion');

    // Admin aprueba el pago y activa Plan Premium
    const admin = await dataService.login('admin@demo.cercadelau.app', 'Admin1234*');
    await dataService.adminReviewSubscriptionPayment(admin.id, subPay.id, true, 'Verificado');

    // Ahora owner-2 puede registrar su segunda residencia
    await dataService.login('elena.propietario@demo.cercadelau.app', 'Demo1234*');
    const createdRes = await dataService.saveResidence(owner2.id, {
      name: 'Residencia Extra Premium',
      description: 'Segunda residencia desbloqueada con Plan Premium',
      address: 'Calle 10 # 5',
      neighborhood: 'Centro',
      city: 'Ciudad Universitaria',
      latitude: 4.64,
      longitude: -74.07,
      gender_policy: 'mixta',
      base_price: 200,
      photos: [],
      services: {
        agua: true,
        gas: true,
        electricidad: true,
        internet: true,
        mobiliario: true,
        lavadora: false,
        cocina: true,
      },
      amenities: [],
      rules: [],
      nearest_university_id: 'uni-1',
      is_active: true,
    });
    expect(createdRes.is_featured).toBe(true);
  });
});
