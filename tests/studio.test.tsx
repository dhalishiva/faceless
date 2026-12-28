import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkerRequest, WorkerResponse } from '@/features/studio/engine/protocol';
import { Studio } from '@/features/studio';

type Reply = (request: Extract<WorkerRequest, { type: 'generate' }>) => WorkerResponse;
let reply: Reply;

/** Stands in for the voice worker at its message boundary. */
class FakeWorker extends EventTarget {
  postMessage(message: WorkerRequest) {
    if (message.type !== 'generate') return;
    queueMicrotask(() => this.dispatchEvent(new MessageEvent('message', { data: reply(message) })));
  }
  terminate() { /* nothing to stop */ }
}

const done: Reply = ({ id }) => ({
  type: 'done',
  id,
  narration: {
    audio: new Float32Array(2400),
    sampleRate: 24_000,
    timeline: { words: [{ text: 'Hi', start: 0, end: 1, paragraph: 1 }], headlineEnd: 0, breaks: [], duration: 2 },
  },
});

beforeEach(() => {
  vi.stubGlobal('Worker', FakeWorker);
  reply = done;
});

describe('studio', () => {
  it('asks for narration before making a voice', async () => {
    render(<Studio />);
    await userEvent.click(screen.getByRole('button', { name: 'Generate voice' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Add some narration first.');
    expect(screen.getByLabelText('Narration')).toHaveFocus();
  });

  it('moves from voice to video, and notices when the voice is out of date', async () => {
    render(<Studio />);
    await userEvent.type(screen.getByLabelText('Narration'), 'Hello there.');
    await userEvent.click(screen.getByRole('button', { name: 'Generate voice' }));
    expect(await screen.findByRole('button', { name: 'Create video' })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Narration'), ' More.');
    expect(screen.getByRole('button', { name: 'Update voice' })).toBeInTheDocument();
  });

  it('explains a failed download and lets the visitor try again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    reply = ({ id }) => ({ type: 'error', id, code: 'network', detail: 'offline' });
    render(<Studio />);
    await userEvent.type(screen.getByLabelText('Narration'), 'Hello.');
    await userEvent.click(screen.getByRole('button', { name: 'Generate voice' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Check your connection');
    expect(screen.getByRole('button', { name: 'Generate voice' })).toBeEnabled();
  });

  it('says so when the browser cannot save video', async () => {
    render(<Studio />);
    expect(await screen.findByText(/can’t save MP4 video/)).toBeInTheDocument();
  });

  it('offers every background as a labelled choice', async () => {
    render(<Studio />);
    const group = screen.getByRole('radiogroup', { name: 'Background' });
    const choice = within(group).getByRole('radio', { name: 'Night road' });
    await userEvent.click(choice);
    expect(choice).toBeChecked();
  });

  it('lets the visitor pick another voice, with Adam chosen first', async () => {
    render(<Studio />);
    const narrator = screen.getByLabelText('Narrator');
    expect(narrator).toHaveDisplayValue(/^Adam/);
    await userEvent.selectOptions(narrator, screen.getByRole('option', { name: /^Bella/ }));
    expect(narrator).toHaveDisplayValue(/^Bella/);
  });

  it('offers a thumbnail once there is a headline', async () => {
    render(<Studio />);
    const button = screen.getByRole('button', { name: 'Download thumbnail' });
    expect(button).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Headline'), 'I live alone.');
    expect(button).toBeEnabled();
  });

  it('ignores a damaged saved draft', () => {
    localStorage.setItem('storyloop.project.v1', '{"headline":5}');
    render(<Studio />);
    expect(screen.getByLabelText('Headline')).toHaveValue('');
  });
});
