declare module 'three/examples/jsm/loaders/STLLoader' {
  import { Loader } from 'three'
  import type { BufferGeometry } from 'three'

  export class STLLoader extends Loader<BufferGeometry> {
    load(
      url: string,
      onLoad: (geometry: BufferGeometry) => void,
      onProgress?: (event: ProgressEvent<EventTarget>) => void,
      onError?: (event: unknown) => void,
    ): void

    parse(data: ArrayBuffer | string): BufferGeometry
  }
}
