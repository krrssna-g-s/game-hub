' Wooplio TV — BrightScript HTTP Room Bridge Task
' Talks to POST /api/tv/rooms, GET /api/tv/rooms/:code/state, and POST /api/tv/rooms/:code/action

sub init()
    m.top.functionName = "executeRequest"
end sub

sub executeRequest()
    reqType = m.top.requestType
    baseUrl = m.top.baseUrl
    if baseUrl = invalid or baseUrl = "" then baseUrl = "https://wooplio.com"

    if reqType = "create_room"
        res = doHttpRequest("POST", baseUrl + "/api/tv/rooms", {
            themeId: "studio",
            locationId: "us"
        }, "")
        if res <> invalid
            m.top.response = { kind: "create_room", data: res }
        end if
    else if reqType = "poll_state"
        code = m.top.roomCode
        if code = invalid or code = "" then return
        res = doHttpRequest("GET", baseUrl + "/api/tv/rooms/" + code + "/state", invalid, m.top.tvToken)
        if res <> invalid
            m.top.response = { kind: "poll_state", data: res }
        end if
    else if reqType = "send_action"
        code = m.top.roomCode
        if code = invalid or code = "" then return
        payload = m.top.actionPayload
        if payload = invalid then return
        res = doHttpRequest("POST", baseUrl + "/api/tv/rooms/" + code + "/action", payload, m.top.tvToken)
        if res <> invalid
            m.top.response = { kind: "send_action", data: res }
        end if
    end if
end sub

function doHttpRequest(method as String, url as String, bodyObj as Dynamic, tvToken as String) as Dynamic
    xfer = CreateObject("roUrlTransfer")
    port = CreateObject("roMessagePort")
    xfer.SetMessagePort(port)
    xfer.SetUrl(url)
    xfer.SetCertificatesFile("common:/certs/ca-bundle.crt")
    xfer.InitClientCertificates()
    xfer.AddHeader("Content-Type", "application/json")
    xfer.AddHeader("Accept", "application/json")
    if tvToken <> invalid and tvToken <> ""
        xfer.AddHeader("x-tv-token", tvToken)
    end if
    xfer.RetainBodyOnError(true)

    started = false
    if method = "POST"
        bodyStr = "{}"
        if bodyObj <> invalid
            bodyStr = FormatJson(bodyObj)
        end if
        started = xfer.AsyncPostFromString(bodyStr)
    else
        started = xfer.AsyncGetToString()
    end if

    if not started
        m.top.errorMessage = "Network request failed to start"
        return invalid
    end if

    msg = wait(8000, port)
    if type(msg) = "roUrlEvent"
        code = msg.GetResponseCode()
        raw = msg.GetString()
        if code >= 200 and code < 300
            parsed = ParseJson(raw)
            if parsed <> invalid
                return parsed
            end if
            m.top.errorMessage = "Invalid JSON response"
            return invalid
        else
            m.top.errorMessage = "HTTP " + Str(code).Trim()
            return invalid
        end if
    else
        xfer.AsyncCancel()
        m.top.errorMessage = "Request timed out"
        return invalid
    end if
end function
