[CmdletBinding(DefaultParameterSetName = 'Send')]
param(
    [Parameter(Mandatory, ParameterSetName = 'Send')]
    [switch] $SendTestEmail,

    [Parameter(Mandatory, ParameterSetName = 'Verify')]
    [ValidatePattern('^notify-dev-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$')]
    [string] $VerifyEventId
)

$ErrorActionPreference = 'Stop'
$project = 'estrada-engineering-dev'
$region = 'us-east1'
$jobName = 'estrada-contact-notifications-dev'
$jobPath = "projects/$project/locations/$region/jobs/$jobName"
$collectionUrl = "https://firestore.googleapis.com/v1/projects/$project/databases/(default)/documents/contactRequests"

$token = gcloud auth print-access-token --configuration=estrada-engineering-dev --quiet
if ($LASTEXITCODE -ne 0 -or -not $token) { throw 'No se pudo obtener un token OAuth de gcloud.' }
$headers = @{ Authorization = "Bearer $token" }

if ($PSCmdlet.ParameterSetName -eq 'Send') {
    if (-not $SendTestEmail) { throw 'Use -SendTestEmail para autorizar el envio de prueba.' }
    $schedule = Invoke-RestMethod -Headers $headers -Uri "https://cloudscheduler.googleapis.com/v1/$jobPath"
    if ($schedule.state -cne 'PAUSED') { throw 'La prueba requiere que Scheduler este en PAUSED.' }

    $job = Invoke-RestMethod -Headers $headers -Uri "https://run.googleapis.com/v2/$jobPath"
    $jobEnv = @{}
    foreach ($entry in $job.template.template.containers[0].env) {
        $jobEnv[$entry.name] = $entry.value
    }
    if ($jobEnv.APP_ENV -cne 'dev' -or $jobEnv.APP_BUILD_PROFILE -cne 'review' -or
        $jobEnv.CONTACT_FIRESTORE_PROJECT -cne $project -or $jobEnv.CONTACT_NOTIFICATION_ENABLED -cne '1' -or
        $jobEnv.CONTACT_NOTIFICATION_BATCH -cne '1' -or $jobEnv.ContainsKey('CONTACT_NOTIFICATION_EVENT_ID')) {
        throw 'El Job debe estar habilitado en modo lote DEV/REVIEW.'
    }

    $eventId = "notify-dev-$([guid]::NewGuid().ToString('D'))"
    $body = @{
        fields = @{
            kind = @{ stringValue = 'contact-notification-technical-v1' }
            environment = @{ stringValue = 'dev' }
            notification = @{
                mapValue = @{
                    fields = @{
                        eventId = @{ stringValue = $eventId }
                        state = @{ stringValue = 'queued' }
                        attempts = @{ integerValue = '0' }
                        createdAt = @{ integerValue = [string][DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() }
                    }
                }
            }
        }
    } | ConvertTo-Json -Depth 8 -Compress

    Write-Host "Evento de prueba: $eventId"
    # createDocument fails if the ID already exists.
    $create = @{
        Method = 'Post'
        Headers = $headers
        ContentType = 'application/json'
        Body = $body
        Uri = "${collectionUrl}?documentId=$eventId"
    }
    Invoke-RestMethod @create | Out-Null

    gcloud run jobs execute $jobName --configuration=estrada-engineering-dev --project=$project --region=$region --wait
    if ($LASTEXITCODE -ne 0) {
        throw "Fallo la ejecucion. Consulte $eventId con -VerifyEventId antes de intentar otro envio."
    }
} else {
    $eventId = $VerifyEventId
}

$document = Invoke-RestMethod -Headers $headers -Uri "$collectionUrl/$eventId"
$notification = $document.fields.notification.mapValue.fields
[pscustomobject]@{
    EventId    = $eventId
    State      = $notification.state.stringValue
    Attempts   = $notification.attempts.integerValue
    ProviderId = $notification.providerId.stringValue
    RetryAtMs  = $notification.retryAt.integerValue
}
if ($notification.state.stringValue -cne 'accepted' -or -not $notification.providerId.stringValue) {
    throw "El evento $eventId aun no tiene confirmacion de Resend. Consulte su estado antes de crear otro."
}
