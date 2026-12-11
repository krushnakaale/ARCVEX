#include <windows.h>
#include <shlobj.h>
#include <shlwapi.h>
#include <wrl.h>
#include <WebView2.h>
#include <filesystem>
#include <string>

using Microsoft::WRL::Callback;
using Microsoft::WRL::ComPtr;
using namespace std::string_literals;

static const auto home = L"https://snake.arcvex.local/index.html";
static wchar_t gameTitle[128] = L"Snake Evolution";
static ComPtr<ICoreWebView2Environment> environment;
static ComPtr<ICoreWebView2Controller> controller;
static ComPtr<ICoreWebView2> view;

static void resize(HWND window) {
    if (!controller) return;
    RECT bounds;
    GetClientRect(window, &bounds);
    controller->put_Bounds(bounds);
}

static HRESULT fail(HWND window, HRESULT result) {
    const auto message = L"Could not open the game. Microsoft Edge WebView2 Runtime is required. Error: "s +
        std::to_wstring(static_cast<unsigned int>(result));
    MessageBoxW(window, message.c_str(), gameTitle, MB_OK | MB_ICONERROR);
    DestroyWindow(window);
    return S_OK;
}

static HRESULT serve(ICoreWebView2WebResourceRequestedEventArgs* args) {
    ComPtr<ICoreWebView2WebResourceRequest> request;
    LPWSTR raw = nullptr;
    if (FAILED(args->get_Request(&request)) || FAILED(request->get_Uri(&raw))) return E_FAIL;
    const std::wstring url(raw);
    CoTaskMemFree(raw);
    const bool html = url == home;
    const bool script = url == L"https://snake.arcvex.local/game.js";
    ComPtr<IStream> stream;
    if (html || script) {
        const auto resource = FindResourceW(nullptr, MAKEINTRESOURCEW(html ? 101 : 102), RT_RCDATA);
        if (!resource) return E_FAIL;
        const auto bytes = LockResource(LoadResource(nullptr, resource));
        if (!bytes) return E_FAIL;
        stream.Attach(SHCreateMemStream(static_cast<const BYTE*>(bytes), SizeofResource(nullptr, resource)));
        if (!stream) return E_OUTOFMEMORY;
    }
    ComPtr<ICoreWebView2WebResourceResponse> response;
    const auto headers = html
        ? L"Content-Type: text/html; charset=utf-8\r\nContent-Security-Policy: default-src 'self'; style-src 'unsafe-inline'; img-src 'self' data:; worker-src 'self' blob:; object-src 'none'\r\n"
        : L"Content-Type: application/javascript; charset=utf-8\r\n";
    const auto result = environment->CreateWebResourceResponse(stream.Get(), stream ? 200 : 404,
        stream ? L"OK" : L"Not Found", headers, &response);
    return FAILED(result) ? result : args->put_Response(response.Get());
}

static HRESULT configure(HWND window) {
    if (FAILED(controller->get_CoreWebView2(&view))) return fail(window, E_FAIL);
    resize(window);
    EventRegistrationToken token{};
    if (FAILED(view->AddWebResourceRequestedFilter(L"https://snake.arcvex.local/*", COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL))) {
        return fail(window, E_FAIL);
    }
    if (FAILED(view->add_WebResourceRequested(Callback<ICoreWebView2WebResourceRequestedEventHandler>(
        [](ICoreWebView2*, ICoreWebView2WebResourceRequestedEventArgs* args) { return serve(args); }).Get(), &token))) {
        return fail(window, E_FAIL);
    }
    view->add_NavigationStarting(Callback<ICoreWebView2NavigationStartingEventHandler>(
        [](ICoreWebView2*, ICoreWebView2NavigationStartingEventArgs* args) -> HRESULT {
            LPWSTR raw = nullptr;
            if (SUCCEEDED(args->get_Uri(&raw))) {
                if (std::wstring(raw) != home) args->put_Cancel(TRUE);
                CoTaskMemFree(raw);
            }
            return S_OK;
        }).Get(), &token);
    view->add_WebMessageReceived(Callback<ICoreWebView2WebMessageReceivedEventHandler>(
        [window](ICoreWebView2*, ICoreWebView2WebMessageReceivedEventArgs* args) -> HRESULT {
            LPWSTR source = nullptr;
            LPWSTR message = nullptr;
            if (SUCCEEDED(args->get_Source(&source)) && SUCCEEDED(args->TryGetWebMessageAsString(&message)) &&
                std::wstring(source) == home && std::wstring(message) == L"snake-exit") {
                PostMessageW(window, WM_CLOSE, 0, 0);
            }
            CoTaskMemFree(source);
            CoTaskMemFree(message);
            return S_OK;
        }).Get(), &token);
    const auto status = view->Navigate(home);
    return FAILED(status) ? fail(window, status) : S_OK;
}

static LRESULT CALLBACK windowProc(HWND window, UINT message, WPARAM wParam, LPARAM lParam) {
    if (message == WM_SIZE) resize(window);
    if (message == WM_DESTROY) {
        if (controller) controller->Close();
        view.Reset();
        controller.Reset();
        environment.Reset();
        PostQuitMessage(0);
        return 0;
    }
    return DefWindowProcW(window, message, wParam, lParam);
}

int WINAPI wWinMain(HINSTANCE instance, HINSTANCE, PWSTR, int show) {
    LoadStringW(instance, 104, gameTitle, ARRAYSIZE(gameTitle));
    if (!gameTitle[0]) wcscpy_s(gameTitle,L"Snake Evolution");
    if (FAILED(CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED))) return 1;
    SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
    WNDCLASSW wc{};
    wc.lpfnWndProc = windowProc;
    wc.hInstance = instance;
    wc.lpszClassName = L"ArcVexSnakeEvolution";
    wc.hCursor = LoadCursorW(nullptr, IDC_ARROW);
    wc.hbrBackground = reinterpret_cast<HBRUSH>(GetStockObject(BLACK_BRUSH));
    RegisterClassW(&wc);
    const HWND window = CreateWindowExW(0, wc.lpszClassName, gameTitle, WS_OVERLAPPEDWINDOW,
        CW_USEDEFAULT, CW_USEDEFAULT, 980, 820, nullptr, nullptr, instance, nullptr);
    if (!window) { CoUninitialize(); return 1; }
    ShowWindow(window, show);
    const wchar_t* profileOverride = _wgetenv(L"ARCVEX_SNAKE_PROFILE_DIR");
    PWSTR local = nullptr;
    if (!profileOverride && FAILED(SHGetKnownFolderPath(FOLDERID_LocalAppData, 0, nullptr, &local))) {
        fail(window, E_FAIL); CoUninitialize(); return 1;
    }
    const auto profile = profileOverride ? std::filesystem::path(profileOverride)
        : std::filesystem::path(local) / L"ArcVex" / gameTitle;
    CoTaskMemFree(local);
    const auto status = CreateCoreWebView2EnvironmentWithOptions(nullptr, profile.c_str(), nullptr,
        Callback<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler>(
            [window](HRESULT result, ICoreWebView2Environment* created) -> HRESULT {
                if (!IsWindow(window)) return S_OK;
                if (FAILED(result) || !created) return fail(window, result);
                environment = created;
                const auto creating = created->CreateCoreWebView2Controller(window,
                    Callback<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler>(
                        [window](HRESULT result, ICoreWebView2Controller* created) -> HRESULT {
                            if (!IsWindow(window)) return S_OK;
                            if (FAILED(result) || !created) return fail(window, result);
                            controller = created;
                            return configure(window);
                        }).Get());
                return FAILED(creating) ? fail(window, creating) : S_OK;
            }).Get());
    if (FAILED(status)) fail(window, status);
    MSG message;
    while (GetMessageW(&message, nullptr, 0, 0) > 0) {
        TranslateMessage(&message);
        DispatchMessageW(&message);
    }
    CoUninitialize();
    return 0;
}
