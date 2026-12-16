/// <reference lib="webworker" />
import type { WriterRequest, WriterResponse } from './protocol';
import { buildExample, buildPdf, buildPdfs, WriteProblem } from './write';

const scope = self as unknown as DedicatedWorkerGlobalScope;

scope.addEventListener(
  'message',
  async (event: MessageEvent<WriterRequest>) => {
    const request = event.data;
    let response: WriterResponse;
    try {
      const files =
        request.type === 'example'
          ? await buildExample()
          : request.type === 'split'
            ? await buildPdfs(request.sources, request.groups, request.sheet)
            : [await buildPdf(request.sources, request.pages, request.sheet)];
      response = { job: request.job, ok: true, files };
    } catch (error) {
      response = {
        job: request.job,
        ok: false,
        problem: error instanceof WriteProblem ? error.problem : 'unknown',
      };
    }
    const ok = response.ok ? response.files.map((file) => file.buffer) : [];
    scope.postMessage(response, ok as Transferable[]);
  },
);
