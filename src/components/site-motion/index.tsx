'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

const SiteMotion = () => {
  const pathname = usePathname()

  useEffect(() => {
    const root = document.documentElement
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const observed = new WeakSet<Element>()
    const revealObserver = reduceMotion
      ? null
      : new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return
              entry.target.setAttribute('data-visible', 'true')
              revealObserver?.unobserve(entry.target)
            })
          },
          { rootMargin: '0px 0px -9% 0px', threshold: 0.08 },
        )

    const registerRevealTargets = () => {
      document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((element) => {
        if (observed.has(element)) return
        observed.add(element)
        if (reduceMotion) element.setAttribute('data-visible', 'true')
        else revealObserver?.observe(element)
      })
    }

    registerRevealTargets()
    const mutationObserver = new MutationObserver(registerRevealTargets)
    mutationObserver.observe(document.body, { childList: true, subtree: true })

    let animationFrame = 0
    const updatePointer = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      cancelAnimationFrame(animationFrame)
      animationFrame = requestAnimationFrame(() => {
        root.style.setProperty('--pointer-x', `${event.clientX}px`)
        root.style.setProperty('--pointer-y', `${event.clientY}px`)
        root.style.setProperty('--pointer-opacity', '1')
      })
    }
    const hidePointer = () => root.style.setProperty('--pointer-opacity', '0')

    window.addEventListener('pointermove', updatePointer, { passive: true })
    document.documentElement.addEventListener('mouseleave', hidePointer)

    return () => {
      cancelAnimationFrame(animationFrame)
      mutationObserver.disconnect()
      revealObserver?.disconnect()
      window.removeEventListener('pointermove', updatePointer)
      document.documentElement.removeEventListener('mouseleave', hidePointer)
    }
  }, [pathname])

  return (
    <div
      className={[
        'pointer-events-none fixed top-0 left-0 z-[80] h-[360px] w-[360px]',
        'opacity-[var(--pointer-opacity)] transition-opacity duration-300 ease-[ease]',
        '[transform:translate3d(calc(var(--pointer-x)-50%),calc(var(--pointer-y)-50%),0)]',
        'bg-[radial-gradient(circle,rgba(77,159,146,0.1),transparent_68%)] mix-blend-multiply',
        'dark:bg-[radial-gradient(circle,rgba(121,185,175,0.12),transparent_68%)] dark:mix-blend-screen',
        '[@media(hover:none),(pointer:coarse)]:hidden',
      ].join(' ')}
      aria-hidden="true"
    />
  )
}

export default SiteMotion
