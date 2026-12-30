// Que los tests no dependan del idioma del ordenador en el que se pasan
import { vi } from 'vitest';

vi.stubGlobal('navigator', { languages: ['es-ES'] });
