// Copyright 2017-2026 @pezkuwi/types authors & contributors
// SPDX-License-Identifier: Apache-2.0

/// <reference types="@pezkuwi/dev-test/globals.d.ts" />

import { TypeRegistry } from '../../create/index.js';
import { PortableRegistry } from './index.js';

// The hybrid sr25519 + ML-DSA-87 (Duqat) signature is a [u8; 4691] and its public key a
// [u8; 2624]. Every Pezkuwi runtime declares both in MultiSignature and MultiSigner, so a
// metadata that holds them must decode, or no client can connect to the chain at all.
function lookup (len: number): PortableRegistry {
  const types = [
    { id: 0, type: { def: { array: { len, type: 1 } } } },
    { id: 1, type: { def: { primitive: 'U8' } } }
  ];

  // override here is fine, Structs will decode correctly
  return new PortableRegistry(new TypeRegistry(), { types } as unknown as Uint8Array);
}

describe('PortableRegistry/Array', (): void => {
  it('decodes the Duqat signature length', (): void => {
    expect(lookup(4691).getTypeDef(0).type).toEqual('[u8;4691]');
  });

  it('decodes the Duqat public key length', (): void => {
    expect(lookup(2624).getTypeDef(0).type).toEqual('[u8;2624]');
  });

  it('still refuses an absurd length', (): void => {
    expect(() => lookup(8193).getTypeDef(0)).toThrow(/length <= 8192/);
  });
});
