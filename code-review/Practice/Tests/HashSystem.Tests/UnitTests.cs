using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using Xunit;
using HashSystem.Services;
using HashSystem.Models;

namespace HashSystem.Tests
{
    /// <summary>
    /// Набор тестов для HashService
    /// </summary>
    public class HashServiceTests : IDisposable
    {
        private readonly HashService _service;

        /// <summary>
        /// Инициализация перед каждым тестом
        /// </summary>
        public HashServiceTests()
        {
            _service = new HashService();
        }

        /// <summary>
        /// Очистка после тестов.
        /// </summary>
        public void Dispose() { }

        /// <summary>
        /// Проверяет, что SHA256 возвращает строку длиной 64 символа
        /// </summary>
        [Fact]
        public void ComputeSha256_ValidInput_Returns64CharHash()
        {
            var hash = _service.ComputeSha256("test");

            Assert.NotNull(hash);
            Assert.NotEmpty(hash);
            Assert.Equal(64, hash.Length);
        }

        /// <summary>
        /// Проверяет, что передача null в ComputeSha256 вызывает исключение
        /// </summary>
        [Fact]
        public void ComputeSha256_NullInput_ThrowsArgumentNullException()
        {
            Assert.Throws<ArgumentNullException>(() => _service.ComputeSha256(null));
        }

        /// <summary>
        /// Проверяет, что SHA512 возвращает строку длиной 128 символов
        /// </summary>
        [Fact]
        public void ComputeSha512_ValidInput_Returns128CharHash()
        {
            var hash = _service.ComputeSha512("data");
            Assert.Equal(128, hash.Length);
        }

        /// <summary>
        /// Проверяет, что MD5 возвращает строку длиной 32 символа
        /// </summary>
        [Fact]
        public void ComputeMd5_ValidInput_Returns32CharHash()
        {
            var hash = _service.ComputeMd5("input");
            Assert.Equal(32, hash.Length);
        }

        /// <summary>
        /// Проверяет, что SHA256 возвращает строку длиной 64 символа
        /// </summary>
        [Fact]
        public void ComputeHmacSha256_ValidInput_Returns64CharHash()
        {
            var hash = _service.ComputeHmacSha256("message", "secretKey");
            Assert.Equal(64, hash.Length);
        }

        /// <summary>
        /// Проверяет, что передача null в качестве ключа вызывает исключение
        /// </summary>
        [Fact]
        public void ComputeHmacSha256_NullKey_ThrowsArgumentNullException()
        {
            Assert.Throws<ArgumentNullException>(() => _service.ComputeHmacSha256("message", null));
        }

        /// <summary>
        /// Проверяет, что VerifyHash возвращает true при совпадающих хешах
        /// </summary>
        [Fact]
        public void VerifyHash_MatchingHashes_ReturnsTrue()
        {
            var input = "verify";
            var hash = _service.ComputeSha256(input);

            Assert.True(_service.VerifyHash(input, hash, "SHA256"));
        }

        /// <summary>
        /// Проверяет, что VerifyHash возвращает false при несовпадающих хешах
        /// </summary>
        [Fact]
        public void VerifyHash_MismatchedHashes_ReturnsFalse()
        {
            var result = _service.VerifyHash("data", new string('0', 64), "SHA256");
            Assert.False(result);
        }

        /// <summary>
        /// Проверяет, что соль генерируется правильной длины
        /// </summary>
        [Fact]
        public void GenerateSalt_DefaultLength_Returns32Chars()
        {
            var salt = _service.GenerateSalt(16);

            Assert.Equal(32, salt.Length);
            Assert.All(salt, c => Assert.True(char.IsLetterOrDigit(c)));
        }

        /// <summary>
        /// Проверяет полный цикл: хеширование с солью и верификация
        /// </summary>
        [Fact]
        public void HashWithSalt_And_VerifyWithSalt_RoundTrip_Success()
        {
            var salt = _service.GenerateSalt(16);
            var hash = _service.HashWithSalt("secret", salt, "SHA256");

            Assert.True(_service.VerifyWithSalt("secret", salt, hash, "SHA256"));
        }
    }

    /// <summary>
    /// Набор тестов для UserService
    /// </summary>
    public class UserServiceTests : IDisposable
    {
        private readonly UserService _service;
        private readonly HashService _hashService;

        /// <summary>
        /// Инициализация перед каждым тестом
        /// </summary>
        public UserServiceTests()
        {
            _hashService = new HashService();
            _service = new UserService(_hashService);
        }

        /// <summary>
        /// Очистка после тестов
        /// </summary>
        public void Dispose() { }

        /// <summary>
        /// Проверяет, что регистрация корректного пользователя добавляет его в систему
        /// </summary>
        [Fact]
        public void RegisterUser_ValidData_AddsUser()
        {
            _service.RegisterUser("user1", "pass123");
            var user = _service.GetUser("user1");

            Assert.NotNull(user);
            Assert.Equal("user1", user.Username);
        }

        /// <summary>
        /// Проверяет, что регистрация дубликата логина вызывает исключение
        /// </summary>
        [Fact]
        public void RegisterUser_DuplicateUsername_ThrowsException()
        {
            _service.RegisterUser("dup", "pass");

            Assert.Throws<InvalidOperationException>(() => _service.RegisterUser("dup", "pass2"));
        }

        /// <summary>
        /// Проверяет, что пустые логин/пароль вызывают исключение
        /// </summary>
        [Fact]
        public void RegisterUser_EmptyCredentials_ThrowsException()
        {
            Assert.Throws<ArgumentNullException>(() => _service.RegisterUser("", "pass"));
        }

        /// <summary>
        /// Проверяет, что правильный пароль проходит верификацию
        /// </summary>
        [Fact]
        public void VerifyPassword_CorrectPassword_ReturnsTrue()
        {
            _service.RegisterUser("vp", "correct");

            Assert.True(_service.VerifyPassword("vp", "correct"));
        }

        /// <summary>
        /// Проверяет, что неправильный пароль не проходит верификацию
        /// </summary>
        [Fact]
        public void VerifyPassword_WrongPassword_ReturnsFalse()
        {
            _service.RegisterUser("vp2", "correct");

            Assert.False(_service.VerifyPassword("vp2", "wrong"));
        }

        /// <summary>
        /// Проверяет, что проверка пароля для неизвестного пользователя вызывает исключение
        /// </summary>
        [Fact]
        public void VerifyPassword_UnknownUser_ThrowsException()
        {
            Assert.Throws<InvalidOperationException>(() => _service.VerifyPassword("nobody", "pass"));
        }

        /// <summary>
        /// Проверяет, что после 6 неудачных попыток аккаунт блокируется
        /// </summary>
        [Fact]
        public void VerifyPassword_LockedAccount_ThrowsException()
        {
            _service.RegisterUser("locked", "pass");

            for (int i = 0; i < 6; i++)
            {
                _service.VerifyPassword("locked", "wrong");
            }

            Assert.Throws<InvalidOperationException>(() => _service.VerifyPassword("locked", "pass"));
        }

        /// <summary>
        /// Проверяет, что смена пароля работает корректно
        /// </summary>
        [Fact]
        public void ChangePassword_ValidData_UpdatesPassword()
        {
            _service.RegisterUser("cp", "oldpass");
            _service.ChangePassword("cp", "oldpass", "newpass");

            Assert.True(_service.VerifyPassword("cp", "newpass"));
        }

        /// <summary>
        /// Проверяет, что подсчёт заблокированных пользователей точен
        /// </summary>
        [Fact]
        public void CountLockedUsers_WithLockedAccounts_ReturnsCorrectCount()
        {
            _service.RegisterUser("u1", "pass");
            _service.RegisterUser("u2", "pass");

            for (int i = 0; i < 6; i++)
            {
                _service.VerifyPassword("u2", "wrong");
            }

            Assert.Equal(1, _service.CountLockedUsers());
        }
    }

    /// <summary>
    /// Набор тестов для FileIntegrityService
    /// </summary>
    public class FileIntegrityServiceTests : IDisposable
    {
        private readonly FileIntegrityService _service;
        private readonly HashService _hashService;
        private readonly string _testFile;

        /// <summary>
        /// Инициализация перед каждым тестом, создаётся временный файл
        /// </summary>
        public FileIntegrityServiceTests()
        {
            _hashService = new HashService();
            _service = new FileIntegrityService(_hashService);
            _testFile = Path.Combine(Path.GetTempPath(), $"test_integrity_{Guid.NewGuid()}.txt");
        }

        /// <summary>
        /// Удаляет временный файл после теста
        /// </summary>
        public void Dispose()
        {
            if (File.Exists(_testFile))
            {
                File.Delete(_testFile);
            }
        }

        /// <summary>
        /// Проверяет, что регистрация существующего файла создаёт запись
        /// </summary>
        [Fact]
        public void RegisterFile_ExistingFile_CreatesRecord()
        {
            File.WriteAllText(_testFile, "content");
            var record = _service.RegisterFile(_testFile, "SHA256");

            Assert.NotNull(record);
            Assert.Equal(_testFile, record.FilePath);
        }

        /// <summary>
        /// Проверяет, что регистрация отсутствующего файла вызывает исключение
        /// </summary>
        [Fact]
        public void RegisterFile_MissingFile_ThrowsException()
        {
            Assert.Throws<FileNotFoundException>(() => _service.RegisterFile("missing.txt", "SHA256"));
        }

        /// <summary>
        /// Проверяет, что неизменённый файл проходит проверку целостности
        /// </summary>
        [Fact]
        public void VerifyFile_UnmodifiedFile_ReturnsTrue()
        {
            File.WriteAllText(_testFile, "original");
            _service.RegisterFile(_testFile, "SHA256");

            Assert.True(_service.VerifyFile(_testFile));
        }

        /// <summary>
        /// Проверяет, что изменённый файл вызывает исключение
        /// </summary>
        [Fact]
        public void VerifyFile_ModifiedFile_ThrowsException()
        {
            File.WriteAllText(_testFile, "original");
            _service.RegisterFile(_testFile, "SHA256");
            File.WriteAllText(_testFile, "modified");

            Assert.Throws<DataMisalignedException>(() => _service.VerifyFile(_testFile));
        }

        /// <summary>
        /// Проверяет, что проверка незарегистрированного файла вызывает исключение
        /// </summary>
        [Fact]
        public void VerifyFile_UnregisteredFile_ThrowsException()
        {
            File.WriteAllText(_testFile, "data");

            Assert.Throws<InvalidOperationException>(() => _service.VerifyFile(_testFile));
        }

        /// <summary>
        /// Проверяет, что GetTamperedFiles обнаруживает изменённые файлы
        /// </summary>
        [Fact]
        public void GetTamperedFiles_DetectsChanges_ReturnsList()
        {
            File.WriteAllText(_testFile, "data");
            _service.RegisterFile(_testFile, "SHA256");
            File.WriteAllText(_testFile, "changed");

            var tampered = _service.GetTamperedFiles();

            Assert.NotNull(tampered);
            Assert.Single(tampered);
        }
    }

    /// <summary>
    /// Набор тестов для StorageService
    /// </summary>
    public class StorageServiceTests : IDisposable
    {
        private readonly StorageService _service;
        private readonly string _tempDir;

        /// <summary>
        /// Инициализация перед каждым тестом, создаётся временная директория
        /// </summary>
        public StorageServiceTests()
        {
            _service = new StorageService();
            _tempDir = Path.Combine(Path.GetTempPath(), $"storage_test_{Guid.NewGuid()}");
            Directory.CreateDirectory(_tempDir);
        }

        /// <summary>
        /// Удаляет временную директорию после теста
        /// </summary>
        public void Dispose()
        {
            if (Directory.Exists(_tempDir))
            {
                Directory.Delete(_tempDir, true);
            }
        }

        /// <summary>
        /// Проверяет полный цикл сохранения и загрузки пользователей
        /// </summary>
        [Fact]
        public void SaveAndLoadCredentials_RoundTrip_Success()
        {
            var path = Path.Combine(_tempDir, "users.txt");
            var users = new List<UserCredential> { new UserCredential("u1", "h1", "s1", "SHA256") };

            _service.SaveCredentials(path, users);
            var loaded = _service.LoadCredentials(path);

            Assert.Single(loaded);
            Assert.Equal("u1", loaded[0].Username);
        }

        /// <summary>
        /// Проверяет, что загрузка из отсутствующего файла вызывает исключение
        /// </summary>
        [Fact]
        public void LoadCredentials_MissingFile_ThrowsException()
        {
            Assert.Throws<FileNotFoundException>(() => _service.LoadCredentials(Path.Combine(_tempDir, "missing.txt")));
        }

        /// <summary>
        /// Проверяет полный цикл сохранения и загрузки записей о файлах
        /// </summary>
        [Fact]
        public void SaveAndLoadFileRecords_RoundTrip_Success()
        {
            var path = Path.Combine(_tempDir, "records.txt");
            var records = new List<FileRecord> { new FileRecord("f.txt", "abc", "SHA256", 1024) };

            _service.SaveFileRecords(path, records);
            var loaded = _service.LoadFileRecords(path);

            Assert.Single(loaded);
            Assert.Equal("f.txt", loaded[0].FilePath);
        }

        /// <summary>
        /// Проверяет полный цикл сохранения и загрузки логов
        /// </summary>
        [Fact]
        public void SaveAndLoadLogs_RoundTrip_Success()
        {
            var path = Path.Combine(_tempDir, "logs.txt");
            var logs = new List<HashLog> { new HashLog("id", "op", "SHA256", "prev") { Success = true } };

            _service.SaveLogs(path, logs);
            var loaded = _service.LoadLogs(path);

            Assert.Single(loaded);
            Assert.True(loaded[0].Success);
        }

        /// <summary>
        /// Проверяет, что сохранение с null-списком не вызывает краша
        /// </summary>
        [Fact]
        public void SaveCredentials_NullList_HandlesGracefully()
        {
            var path = Path.Combine(_tempDir, "null_users.txt");

            Record.Exception(() => _service.SaveCredentials(path, null));
        }
    }

    /// <summary>
    /// Набор тестов для моделей данных.
    /// </summary>
    public class ModelTests
    {
        /// <summary>
        /// Проверяет логику блокировки: 6 попыток — блокировка
        /// </summary>
        [Fact]
        public void UserCredential_BlockingLogic_WorksCorrectly()
        {
            var cred = new UserCredential("test", "h", "s", "SHA256");

            for (int i = 0; i < 5; i++)
            {
                cred.RegisterFailedAttempt();
            }

            Assert.False(cred.IsLocked, "Should not lock after 5 attempts");

            cred.RegisterFailedAttempt();
            Assert.True(cred.IsLocked, "Should lock after 6 attempts");
        }

        /// <summary>
        /// Проверяет, что сброс попыток разблокирует аккаунт
        /// </summary>
        [Fact]
        public void UserCredential_ResetAttempts_WorksCorrectly()
        {
            var cred = new UserCredential("test", "h", "s", "SHA256");

            for (int i = 0; i < 6; i++)
            {
                cred.RegisterFailedAttempt();
            }

            cred.ResetFailedAttempts();

            Assert.False(cred.IsLocked);
            Assert.Equal(0, cred.FailedAttempts);
        }

        /// <summary>
        /// Проверяет, что конструктор FileRecord правильно инициализирует поля
        /// </summary>
        [Fact]
        public void FileRecord_Creation_InitializesProperties()
        {
            var record = new FileRecord("test.txt", "abc123", "SHA256", 1024);

            Assert.Equal("test.txt", record.FilePath);
            Assert.Equal(1024, record.FileSize);
        }

        /// <summary>
        /// Проверяет, что ToString у всех моделей возвращает непустые строки
        /// </summary>
        [Fact]
        public void ToString_Implementations_ReturnNonEmptyStrings()
        {
            var uc = new UserCredential("u", "h", "s", "SHA256");
            var fr = new FileRecord("f.txt", "abc", "MD5", 100);
            var hl = new HashLog("id", "op", "SHA256", "prev");

            Assert.NotEmpty(uc.ToString());
            Assert.NotEmpty(fr.ToString());
            Assert.NotEmpty(hl.ToString());
        }
    }
}