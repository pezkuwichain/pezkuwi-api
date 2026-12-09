// Copyright 2017-2026 @pezkuwi/types authors & contributors
// SPDX-License-Identifier: Apache-2.0

/// <reference types="@pezkuwi/dev-test/globals.d.ts" />

import type { Enum, Struct } from '@pezkuwi/types-codec';

import rpcMetadata from '@pezkuwi/types-support/metadata/static-bizinikiwi';

import { TypeRegistry } from '../../create/index.js';
import { Metadata } from '../Metadata.js';

interface TypeJson { id: number; type: { path: string[]; def: Record<string, any> } }
interface MetadataJson { magicNumber: number; metadata: { v14: { lookup: { types: TypeJson[] } } } }

// The static metadata with a fifth MultiSignature variant, as Pezkuwi runtimes declare it:
// Duqat(DuqatSignature { public: [u8; 2624], signature: [u8; 4691] }) at index 4.
function withDuqat (): TypeRegistry {
  const json = new Metadata(new TypeRegistry(), rpcMetadata).toJSON() as unknown as MetadataJson;
  const { types } = json.metadata.v14.lookup;
  const sig = types.find(({ type }) => type.path.join('::') === 'sp_runtime::MultiSignature');
  const u8 = types.find(({ type }) => type.def['primitive'] === 'U8');

  if (!sig || !u8) {
    throw new Error('static metadata without MultiSignature or u8');
  }

  const next = types.length;

  types.push(
    { id: next, type: { def: { array: { len: 2624, type: u8.id } }, path: [] } },
    { id: next + 1, type: { def: { array: { len: 4691, type: u8.id } }, path: [] } },
    { id: next + 2, type: { def: { composite: { fields: [{ name: 'public', type: next }, { name: 'signature', type: next + 1 }] } }, path: ['sp_runtime', 'DuqatSignature'] } }
  );
  (sig.type.def['variant'] as { variants: unknown[] }).variants.push({ docs: [], fields: [{ type: next + 2 }], index: 4, name: 'Duqat' });

  const registry = new TypeRegistry();

  registry.setMetadata(new Metadata(registry, json as unknown as Uint8Array));

  return registry;
}

describe('PortableRegistry/ExtrinsicSignature', (): void => {
  it('keeps the static MultiSignature when the runtime has only its three variants', (): void => {
    const registry = new TypeRegistry();

    registry.setMetadata(new Metadata(registry, rpcMetadata));

    expect(registry.getDefinition('ExtrinsicSignature')).toEqual('MultiSignature');
  });

  it('decodes a Duqat signature with the runtime MultiSignature', (): void => {
    const registry = withDuqat();
    const u8a = new Uint8Array(1 + 2624 + 4691);

    u8a[0] = 4;
    u8a.fill(0x11, 1, 1 + 2624);
    u8a.fill(0x22, 1 + 2624);

    const sig = registry.createType('ExtrinsicSignature', u8a) as unknown as Enum;
    const duqat = sig.value as Struct;

    expect(registry.getDefinition('ExtrinsicSignature')).not.toEqual('MultiSignature');
    expect(sig.type).toEqual('Duqat');
    expect(sig.encodedLength).toEqual(7316);
    expect(duqat.get('public')?.encodedLength).toEqual(2624);
    expect(duqat.get('signature')?.encodedLength).toEqual(4691);
    expect(sig.toU8a()).toEqual(u8a);
  });

  it('still decodes sr25519 signatures with the runtime MultiSignature', (): void => {
    const sig = withDuqat().createType('ExtrinsicSignature', new Uint8Array([1, ...new Uint8Array(64).fill(7)])) as unknown as Enum;

    expect(sig.type).toEqual('Sr25519');
    expect(sig.encodedLength).toEqual(65);
  });
});
