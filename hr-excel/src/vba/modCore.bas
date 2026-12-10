Option Explicit
' ============================================================
'  HR Management System - core helpers & navigation
'  Arabic texts are stored as UTF-16 hex inside AR("...") so the
'  code works on any Windows language setting.
' ============================================================
#If Mac Then
#Else
#If VBA7 Then
Private Declare PtrSafe Function MessageBoxW Lib "user32" (ByVal hWnd As LongPtr, ByVal lpText As LongPtr, ByVal lpCaption As LongPtr, ByVal uType As Long) As Long
#Else
Private Declare Function MessageBoxW Lib "user32" (ByVal hWnd As Long, ByVal lpText As Long, ByVal lpCaption As Long, ByVal uType As Long) As Long
#End If
#End If

' ---- columns of table tblEmp
Public Const C_ID As Long = 1
Public Const C_NAME As Long = 2
Public Const C_GENDER As Long = 3
Public Const C_NAT As Long = 4
Public Const C_NID As Long = 5
Public Const C_DOB As Long = 6
Public Const C_AGE As Long = 7
Public Const C_HIRE As Long = 8
Public Const C_SVC As Long = 9
Public Const C_DEPT As Long = 10
Public Const C_JOB As Long = 11
Public Const C_MGR As Long = 12
Public Const C_CONTRACT As Long = 13
Public Const C_CEND As Long = 14
Public Const C_IDEXP As Long = 15
Public Const C_STATUS As Long = 16
Public Const C_BASIC As Long = 19
Public Const C_TOTAL As Long = 23

Public Const SHEET_PWD As String = "1234"

' ---- decode Arabic text stored as hex (4 hex digits per character)
Public Function AR(ByVal h As String) As String
    Dim i As Long, s As String
    For i = 1 To Len(h) Step 4
        s = s & ChrW(CLng(Val("&H" & Mid$(h, i, 4) & "&")))
    Next i
    AR = s
End Function

' ---- Unicode message box with right-to-left layout
Public Function Msg(ByVal txt As String, Optional ByVal style As Long = 64) As Long
    Dim ttl As String
    ttl = AR("0646063806270645002006340624064806460020062706440645064806380641064A0646")
#If Mac Then
    Msg = MsgBox(txt, style, ttl)
#Else
    Msg = MessageBoxW(Application.hWnd, StrPtr(txt), StrPtr(ttl), style Or &H80000 Or &H100000)
#End If
End Function

Public Function Ask(ByVal txt As String) As Boolean
    Ask = (Msg(txt, 36) = 6)
End Function

Public Function NR(ByVal nm As String) As Range
    Set NR = ThisWorkbook.Names(nm).RefersToRange
End Function

Public Function StatusTerminated() As String
    StatusTerminated = CStr(NR("StTerm").Value)
End Function

Public Sub FastOn()
    Application.ScreenUpdating = False
    Application.EnableEvents = False
    Application.Calculation = -4135   ' xlCalculationManual
End Sub

Public Sub FastOff()
    Application.Calculation = -4105   ' xlCalculationAutomatic
    Application.EnableEvents = True
    Application.ScreenUpdating = True
    Application.StatusBar = False
End Sub

Public Function OutFolder(ByVal subName As String) As String
    Dim p As String
    p = ThisWorkbook.Path
    If Len(p) = 0 Then
        Msg AR("يرجى حفظ الملف أولاً على جهازك ثم إعادة المحاولة"), 48
        OutFolder = ""
        Exit Function
    End If
    p = p & Application.PathSeparator & subName
    If Len(Dir(p, 16)) = 0 Then MkDir p
    OutFolder = p
End Function

' ---------------------------------------------------- navigation
Private Sub GoSheet(ByVal ws As Worksheet)
    If ws.Visible <> -1 Then ws.Visible = -1
    Application.Goto ws.Range("A1"), True
End Sub

Public Sub GoHome()
    GoSheet shHome
End Sub

Public Sub GoDash()
    GoSheet shDash
End Sub

Public Sub GoEmp()
    GoSheet shEmp
End Sub

Public Sub GoForm()
    GoSheet shForm
End Sub

Public Sub GoCard()
    GoSheet shCard
End Sub

Public Sub GoLeave()
    GoSheet shLeave
End Sub

Public Sub GoAtt()
    GoSheet shAtt
End Sub

Public Sub GoLoan()
    GoSheet shLoan
End Sub

Public Sub GoPay()
    GoSheet shPay
End Sub

Public Sub GoSlip()
    GoSheet shSlip
End Sub

Public Sub GoArch()
    GoSheet shArch
End Sub

Public Sub GoPerf()
    GoSheet shPerf
End Sub

Public Sub GoAlert()
    GoSheet shAlert
End Sub

Public Sub GoSet()
    GoSheet shSet
End Sub


' ---------------------------------------------------- protection
Private Function ProtectedSheets() As Variant
    ProtectedSheets = Array(shDash, shPay, shSlip, shCard, shCalc)
End Function

Public Sub ProtectSheets()
    Dim ws As Variant
    For Each ws In ProtectedSheets()
        ws.Protect Password:=SHEET_PWD, UserInterfaceOnly:=True, AllowFiltering:=True, AllowFormattingColumns:=True
    Next ws
    Msg AR("تم قفل أوراق المعادلات (اللوحة، المسير، القسيمة، ملف الموظف). كلمة المرور: ") & SHEET_PWD
End Sub

Public Sub UnprotectSheets()
    Dim ws As Variant
    For Each ws In ProtectedSheets()
        ws.Unprotect Password:=SHEET_PWD
    Next ws
    Msg AR("تم فتح جميع الأوراق للتعديل")
End Sub

Public Sub ReapplyProtection()
    ' keeps macros working on protected sheets after reopening the file
    Dim ws As Variant
    On Error Resume Next
    For Each ws In ProtectedSheets()
        If ws.ProtectContents Then
            ws.Protect Password:=SHEET_PWD, UserInterfaceOnly:=True, AllowFiltering:=True, AllowFormattingColumns:=True
        End If
    Next ws
End Sub
