import { BACKGROUNDS } from '@/config/backgrounds';
import { usePageMeta } from '@/shared/lib/page-meta';

const COMPONENTS = [
  { name: 'Kokoro 82M voice model', licence: 'Apache-2.0', url: 'https://huggingface.co/hexgrad/Kokoro-82M' },
  { name: 'eSpeak NG, through phonemizer.js', licence: 'GPL-3.0-or-later', url: 'https://github.com/espeak-ng/espeak-ng' },
  { name: 'ONNX Runtime Web', licence: 'MIT', url: 'https://github.com/microsoft/onnxruntime' },
  { name: 'Mediabunny and its AAC encoder', licence: 'MPL-2.0', url: 'https://github.com/Vanilagy/mediabunny' },
  { name: 'React and React Router', licence: 'MIT', url: 'https://react.dev' },
  { name: 'Rubik, Montserrat, Anton and Bangers fonts', licence: 'SIL OFL 1.1', url: 'https://fontsource.org' },
] as const;

export default function LicencesPage() {
  usePageMeta('Licences | StoryLoop', 'The open-source work StoryLoop is built on.');
  return (
    <main className="prose">
      <h1>Licences</h1>
      <p>
        StoryLoop is open source under the GNU General Public License, version 3 or later.{' '}
        <a href="https://github.com/dhalishiva/faceless" rel="noopener">Get the source code</a>.
      </p>
      <h2>Built with</h2>
      <ul>
        {COMPONENTS.map(({ name, licence, url }) => (
          <li key={name}><a href={url} rel="noopener">{name}</a> ({licence})</li>
        ))}
      </ul>
      <h2>Backgrounds</h2>
      <ul>
        {BACKGROUNDS.map(({ id, name, credit, licence }) => (
          <li key={id}>{name}: {credit} ({licence})</li>
        ))}
      </ul>
    </main>
  );
}
