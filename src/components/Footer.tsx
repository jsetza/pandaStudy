import { PandaMark } from './Panda'
import { ZIP_URL } from '../lib/download'

export function Footer() {
  return (
    <footer className="relative border-t border-panda-gray/50 bg-paperDeep/60">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 px-4 py-10 text-center sm:px-6 md:flex-row md:text-left">
        <div className="flex items-center gap-3">
          <PandaMark size={38} />
          <div>
            <p className="font-display text-[19px] font-extrabold leading-none">
              panda<span className="text-bamboo-deep">Study</span>
            </p>
            <p className="mt-1 text-[12.5px] font-bold text-inkSoft">Your study buddy, right on your screen.</p>
          </div>
        </div>
        <p className="text-[13.5px] font-bold text-inkSoft md:mx-auto">
          Built at the <span className="text-bamboo-dark">Berkeley AI Builders Hackathon</span> with{' '}
          <span className="text-bamboo-dark">Qoder</span> 🐼
        </p>
        <div className="flex items-center gap-4">
          <a href={ZIP_URL} download className="text-[13.5px] font-extrabold text-bamboo-deep underline decoration-bamboo/50 decoration-2 underline-offset-4 hover:text-bamboo-dark">
            Download
          </a>
          <a href={`${import.meta.env.BASE_URL}app/`} className="text-[13.5px] font-extrabold text-bamboo-deep underline decoration-bamboo/50 decoration-2 underline-offset-4 hover:text-bamboo-dark">
            Study app
          </a>
          <a href="#install" className="text-[13.5px] font-extrabold text-inkSoft hover:text-bamboo-dark">
            Install guide
          </a>
          <span className="text-[13px] font-bold text-inkSoft/70">© {new Date().getFullYear()}</span>
        </div>
      </div>
    </footer>
  )
}