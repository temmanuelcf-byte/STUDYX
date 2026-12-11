"""Tokens are kept in the macOS Keychain, never in the browser or a JSON file."""
import ctypes
import json
import sys

class KeychainVault:
    service=b"STUDYX Sync Google OAuth"
    def __init__(self):
        self.lib=None
    def library(self):
        if sys.platform!='darwin': raise RuntimeError('MAC_KEYCHAIN_REQUIRED')
        if not self.lib:
            self.lib=ctypes.CDLL('/System/Library/Frameworks/Security.framework/Security')
            self.lib.SecKeychainFindGenericPassword.argtypes=[ctypes.c_void_p,ctypes.c_uint32,ctypes.c_char_p,ctypes.c_uint32,ctypes.c_char_p,ctypes.POINTER(ctypes.c_uint32),ctypes.POINTER(ctypes.c_void_p),ctypes.POINTER(ctypes.c_void_p)]
            self.lib.SecKeychainAddGenericPassword.argtypes=[ctypes.c_void_p,ctypes.c_uint32,ctypes.c_char_p,ctypes.c_uint32,ctypes.c_char_p,ctypes.c_uint32,ctypes.c_char_p,ctypes.c_void_p]
            self.lib.SecKeychainItemModifyAttributesAndData.argtypes=[ctypes.c_void_p,ctypes.c_void_p,ctypes.c_uint32,ctypes.c_char_p]
            self.lib.SecKeychainItemDelete.argtypes=[ctypes.c_void_p]
            self.lib.SecKeychainItemFreeContent.argtypes=[ctypes.c_void_p,ctypes.c_void_p]
            self.cf=ctypes.CDLL('/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation');self.cf.CFRelease.argtypes=[ctypes.c_void_p]
        return self.lib
    def _find(self,account):
        lib=self.library();name=account.encode();length=ctypes.c_uint32();data=ctypes.c_void_p();item=ctypes.c_void_p()
        status=lib.SecKeychainFindGenericPassword(None,len(self.service),self.service,len(name),name,ctypes.byref(length),ctypes.byref(data),ctypes.byref(item))
        if status==-25300:return None,None
        if status:raise RuntimeError('KEYCHAIN_UNAVAILABLE')
        try:return json.loads(ctypes.string_at(data,length.value)),item
        finally:lib.SecKeychainItemFreeContent(None,data)
    def get(self,account):
        value,item=self._find(account)
        if item:self.cf.CFRelease(item)
        return value
    def put(self,account,value):
        lib=self.library();_,item=self._find(account);raw=json.dumps(value).encode();name=account.encode()
        try:status=lib.SecKeychainItemModifyAttributesAndData(item,None,len(raw),raw) if item else lib.SecKeychainAddGenericPassword(None,len(self.service),self.service,len(name),name,len(raw),raw,None)
        finally:
            if item:self.cf.CFRelease(item)
        if status:raise RuntimeError('KEYCHAIN_UNAVAILABLE')
    def delete(self,account):
        lib=self.library();_,item=self._find(account)
        if item:
            try:
                if lib.SecKeychainItemDelete(item):raise RuntimeError('KEYCHAIN_UNAVAILABLE')
            finally:self.cf.CFRelease(item)
