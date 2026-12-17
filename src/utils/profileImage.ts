import API_BASE_URL from './api'

export const getProfileImageUrl = (imagePath: string | null | undefined) => {
    if (!imagePath) return null

    const path = imagePath.trim().replace(/\\/g, '/')
    if (!path) return null
    if (/^(https?:)?\/\//i.test(path)) {
        return path.replace(/\/public\/storage\/hms_files\//i, '/public/hms_files/')
    }
    if (/^(data|blob):/i.test(path)) return path

    const publicBaseUrl = API_BASE_URL.replace(/\/api\/?$/, '')
    const relativePath = path
        .replace(/^\/+/, '')
        .replace(/^public\/+/i, '')
        .replace(/^storage\/(?=hms_files\/)/i, '')
    return `${publicBaseUrl}/${relativePath}`
}
