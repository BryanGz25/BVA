import { Link } from 'react-router-dom'

/** Enlaces secundarios bajo un formulario de cuenta. */
export default function AuthLinks({ links }: { links: readonly { to: string; label: string }[] }) {
  return (
    <ul className="m-0 flex list-none flex-wrap justify-between gap-3 p-0 text-[0.9rem]">
      {links.map((link) => (
        <li key={link.to}>
          <Link to={link.to} className="inline-block py-1 font-semibold text-blue-strong underline-offset-4 hover:underline">
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  )
}
