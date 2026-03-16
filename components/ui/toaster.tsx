'use client'

import Image from 'next/image'
import { useToast } from '@/hooks/use-toast'
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from '@/components/ui/toast'

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, image, action, ...props }) {
        return (
          <Toast key={id} {...props}>
            <div className="flex items-center gap-3">
              {image ? (
                <div className="relative h-14 w-10 overflow-hidden rounded-[12px] border border-white/10 bg-white/10">
                  <Image src={image} alt={typeof title === 'string' ? title : 'Notification'} fill className="object-cover" unoptimized />
                </div>
              ) : null}
              <div className="grid gap-1">
                {title && <ToastTitle>{title}</ToastTitle>}
                {description && (
                  <ToastDescription className="text-white/72">{description}</ToastDescription>
                )}
              </div>
            </div>
            {action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
