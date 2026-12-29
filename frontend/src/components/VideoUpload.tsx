
import { useEffect, useState } from 'react'
import { uploadVideo, publishToYouTube } from '../services/api'
function VideoUpload() {
  const [video, setVideo] = useState<File | null>(null)
  const [videoUrl, setVideoUrl] = useState('')

  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
const [caption, setCaption] = useState('')
const [videoTitle, setVideoTitle] = useState('')
const [validationMessage, setValidationMessage] = useState('')
const [showSummary, setShowSummary] = useState(false)
const [isPublishing, setIsPublishing] = useState(false)
const [uploadProgress, setUploadProgress] = useState(0)
const [publishedUrl, setPublishedUrl] = useState('')
const [privacyStatus, setPrivacyStatus] = useState<
  'private' | 'unlisted' | 'public'
>('private')
  const platforms = [
    { id: 'youtube', name: 'YouTube Shorts', icon: '▶️' },
    { id: 'instagram', name: 'Instagram Reels', icon: '📸' },
    { id: 'facebook', name: 'Facebook Reels', icon: '🌐' },
    { id: 'threads', name: 'Threads Video Posts', icon: '🧵' },
  ]

  useEffect(() => {
    if (!video) {
      setVideoUrl('')
      return
    }

    const url = URL.createObjectURL(video)
    setVideoUrl(url)

    return () => URL.revokeObjectURL(url)
  }, [video])

  function handleVideoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0]

    if (selectedFile) {
      if (!selectedFile.type.startsWith('video/')) {
        alert('Please select a valid video file.')
        event.target.value = ''
        return
      }

      setVideo(selectedFile)
    }
  }

  function handlePlatformChange(platformId: string) {
    setSelectedPlatforms((current) =>
      current.includes(platformId)
        ? current.filter((id) => id !== platformId)
        : [...current, platformId],
    )
  }

  
async function handlePreparePublish() {
  setShowSummary(false)
  setPublishedUrl('')

  if (!video) {
    setValidationMessage('Please select a video first.')
    return
  }

  if (selectedPlatforms.length === 0) {
    setValidationMessage('Please select at least one platform.')
    return
  }

  if (!caption.trim()) {
    setValidationMessage('Please enter a video caption.')
    return
  }
  if (!videoTitle.trim()) {
  setValidationMessage('Please enter a YouTube video title.')
  return
}

  if (!selectedPlatforms.includes('youtube')) {
    setValidationMessage(
      'YouTube publishing is currently available. Please select YouTube Shorts.',
    )
    return
  }
setUploadProgress(0)
  setIsPublishing(true)

  try {
    setValidationMessage('Uploading video to backend...')

    const uploadResult = await uploadVideo(video, (progress) => {
  setUploadProgress(progress)
})

    setValidationMessage('Publishing video to YouTube...')

    const title = videoTitle.trim()

    const publishResult = await publishToYouTube(
  uploadResult.video.filename,
  title,
  caption,
  privacyStatus,
)

    setPublishedUrl(publishResult.videoUrl)

    setValidationMessage(
      `YouTube upload successful! Privacy: ${publishResult.privacyStatus}.`,
    )
  } catch (error) {
    setValidationMessage(
      error instanceof Error ? error.message : 'Publishing failed.',
    )
  } finally {
    setIsPublishing(false)
  }
}

  return (
    <section className="upload-section">
      <h2>Publish Your Video</h2>
      <p>Select a video from your computer to get started.</p>

      <label htmlFor="video-upload" className="upload-button">
        Choose Video
      </label>

      <input
        id="video-upload"
        type="file"
        accept="video/*"
        onChange={handleVideoChange}
        hidden
      />

      {video && (
        <div className="selected-video">
          <p><strong>Selected video:</strong> {video.name}</p>
          <p>Size: {(video.size / (1024 * 1024)).toFixed(2)} MB</p>

          {videoUrl && (
            <video
              className="video-preview"
              src={videoUrl}
              controls
              playsInline
            />
          )}
        </div>
      )}

      <div className="platform-selection">
        <h3>Select Publishing Platforms</h3>
        <p>Choose where you want to publish your video.</p>

        <div className="platform-checkboxes">
          {platforms.map((platform) => (
            <label key={platform.id} className="platform-option">
              <input
                type="checkbox"
                checked={selectedPlatforms.includes(platform.id)}
                onChange={() => handlePlatformChange(platform.id)}
              />

              <span>{platform.icon} {platform.name}</span>
            </label>
          ))}
        </div>

        <p className="selection-count">
          {selectedPlatforms.length} platform(s) selected
        </p>


<div className="caption-section">
  <h3>Video Caption</h3>
  <div className="title-section">
  <h3>YouTube Video Title</h3>
  <p>Enter a title for your YouTube video (maximum 100 characters).</p>

  <input
    type="text"
    value={videoTitle}
    onChange={(event) => setVideoTitle(event.target.value)}
    placeholder="Enter your YouTube video title..."
    maxLength={100}
  />

  <p className="caption-count">
    {videoTitle.length} / 100 characters
  </p>
</div>
  <div className="privacy-section">
  <h3>YouTube Privacy</h3>
  <p>Choose who can watch your uploaded video.</p>

  <select
    value={privacyStatus}
    onChange={(event) =>
      setPrivacyStatus(
        event.target.value as 'private' | 'unlisted' | 'public'
      )
    }
  >
    <option value="private">Private – Only you</option>
    <option value="unlisted">Unlisted – Anyone with the link</option>
    <option value="public">Public – Everyone</option>
  </select>
</div>
  <p>Write a caption to accompany your video.</p>

  <textarea
    value={caption}
    onChange={(event) => setCaption(event.target.value)}
    placeholder="Write your video caption here..."
    rows={5}
    maxLength={2200}
  />

  <p className="caption-count">
    {caption.length} / 2200 characters
  </p>


<div className="publish-actions">
  <button
  type="button"
  className="prepare-button"
  onClick={handlePreparePublish}
  disabled={isPublishing}
>
  {isPublishing ? 'Publishing...' : 'Publish to YouTube'}
</button>

  {validationMessage && (
    <p className="validation-message">{validationMessage}</p>
  )}

  {isPublishing && validationMessage === 'Uploading video to backend...' && (
  <div className="upload-progress">
    <p>Uploading video: {uploadProgress}%</p>
    <progress value={uploadProgress} max="100" />
  </div>
)}
{publishedUrl && (
  <div className="publish-success">
    <h3>🎉 Published Successfully!</h3>
    <p>Your video has been uploaded to YouTube.</p>
    <a
      href={publishedUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="youtube-link"
    >
      ▶ View Your Video on YouTube
    </a>
  </div>
)}

{showSummary && video && (
  <div className="publishing-summary">
    <h3>Publishing Summary</h3>

    <p><strong>Video:</strong> {video.name}</p>

    <p>
      <strong>File size:</strong>{' '}
      {(video.size / (1024 * 1024)).toFixed(2)} MB
    </p>

    <p><strong>Selected platforms:</strong></p>

    <ul>
      {platforms
        .filter((platform) => selectedPlatforms.includes(platform.id))
        .map((platform) => (
          <li key={platform.id}>{platform.name}</li>
        ))}
    </ul>

    <p><strong>Caption:</strong></p>
    <p>{caption}</p>
  </div>
)}

</div>

</div>
      </div>
    </section>
  )
}

export default VideoUpload
