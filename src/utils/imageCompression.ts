/**
 * Resizes and compresses an uploaded image into a square-cropped data URL
 * so mini Polaroid textures look sharp in 3D and stay compact in localStorage.
 */
export function compressImageFile(file: File, maxSize = 420, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the selected image file.'))
    reader.onload = () => {
      const result = reader.result
      if (typeof result !== 'string') {
        reject(new Error('Unexpected image format.'))
        return
      }
      const img = new Image()
      img.onerror = () => reject(new Error('Could not decode the selected image.'))
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = maxSize
        canvas.height = maxSize
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(result)
          return
        }

        // Center-crop to square for crisp Polaroid framing
        const side = Math.min(img.width, img.height)
        const sx = (img.width - side) / 2
        const sy = (img.height - side) / 2

        ctx.fillStyle = '#f8f5ef'
        ctx.fillRect(0, 0, maxSize, maxSize)
        ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize)

        try {
          resolve(canvas.toDataURL('image/jpeg', quality))
        } catch {
          resolve(result)
        }
      }
      img.src = result
    }
    reader.readAsDataURL(file)
  })
}
