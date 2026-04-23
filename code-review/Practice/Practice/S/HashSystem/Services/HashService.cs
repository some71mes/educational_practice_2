using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text;
using HashSystem.Models;

namespace HashSystem.Services
{
    /// <summary>
    /// Всё для хеширования: SHA256, SHA512, MD5, HMAC, соль, верификация, логи.
    /// </summary>
    public class HashService
    {
        private List<HashLog> _logs = new List<HashLog>();

        /// <summary>
        /// Вычисляет SHA256 хеш от строки
        /// </summary>
        /// <param name="input">Входная строка</param>
        /// <returns>Hex-строка хеша</returns>
        /// <exception cref="ArgumentNullException">Если input = null</exception>
        public string ComputeSha256(string input)
        {
            if (input == null) throw new ArgumentNullException(nameof(input));

            using var sha = SHA256.Create();
            var hash = sha.ComputeHash(Encoding.UTF8.GetBytes(input));
            string result = BitConverter.ToString(hash).Replace("-", "").ToLower();

            LogOperation(Guid.NewGuid().ToString(), "ComputeHash", "SHA256",
                        input[..Math.Min(20, input.Length)], result, true);
            return result;
        }

        /// <summary>
        /// Вычисляет SHA512 хеш от строки
        /// </summary>
        /// <param name="input">Входная строка</param>
        /// <returns>Hex-строка хеша</returns>
        /// <exception cref="ArgumentNullException">Если input = null</exception>
        public string ComputeSha512(string input)
        {
            if (input == null) throw new ArgumentNullException(nameof(input));

            using var sha = SHA512.Create();
            var hash = sha.ComputeHash(Encoding.UTF8.GetBytes(input));
            string result = BitConverter.ToString(hash).Replace("-", "").ToLower();

            LogOperation(Guid.NewGuid().ToString(), "ComputeHash", "SHA512",
                        input[..Math.Min(20, input.Length)], result, true);
            return result;
        }

        /// <summary>
        /// Вычисляет MD5 хеш от строки
        /// </summary>
        /// <param name="input">Входная строка</param>
        /// <returns>Hex-строка хеша</returns>
        /// <exception cref="ArgumentNullException">Если input = null</exception>
        public string ComputeMd5(string input)
        {
            if (input == null) throw new ArgumentNullException(nameof(input));

            using var md5 = MD5.Create();
            var hash = md5.ComputeHash(Encoding.UTF8.GetBytes(input));
            string result = BitConverter.ToString(hash).Replace("-", "").ToLower();

            LogOperation(Guid.NewGuid().ToString(), "ComputeHash", "MD5",
                        input[..Math.Min(20, input.Length)], result, true);
            return result;
        }

        /// <summary>
        /// Вычисляет SHA256 с секретным ключом
        /// </summary>
        /// <param name="message">Сообщение</param>
        /// <param name="secretKey">Секретный ключ</param>
        /// <returns>Hex-строка HMAC</returns>
        /// <exception cref="ArgumentNullException">Если message или secretKey = null</exception>
        public string ComputeHmacSha256(string message, string secretKey)
        {
            if (message == null) throw new ArgumentNullException(nameof(message));
            if (secretKey == null) throw new ArgumentNullException(nameof(secretKey));

            using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secretKey));
            var hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(message));
            string result = BitConverter.ToString(hash).Replace("-", "").ToLower();

            LogOperation(Guid.NewGuid().ToString(), "ComputeHMAC", "HMACSHA256",
                        message[..Math.Min(20, message.Length)], result, true);
            return result;
        }

        /// <summary>
        /// Проверяет, совпадает ли хеш от input с expectedHash
        /// </summary>
        /// <param name="input">Входная строка</param>
        /// <param name="expectedHash">Ожидаемый хеш</param>
        /// <param name="algorithm">Алгоритм</param>
        /// <returns>True, если хеши совпадают</returns>
        /// <exception cref="ArgumentNullException">Если любой параметр пуст</exception>
        /// <exception cref="NotSupportedException">Алгоритм не поддерживается</exception>
        public bool VerifyHash(string input, string expectedHash, string algorithm)
        {
            if (string.IsNullOrEmpty(input) || string.IsNullOrEmpty(expectedHash) ||
                string.IsNullOrEmpty(algorithm))
                throw new ArgumentNullException("Входные данные не могут быть пустыми");

            string actualHash = algorithm switch
            {
                "SHA256" => ComputeSha256(input),
                "SHA512" => ComputeSha512(input),
                "MD5" => ComputeMd5(input),
                _ => throw new NotSupportedException($"Алгоритм {algorithm} не поддерживается")
            };

            bool isValid = string.Equals(actualHash, expectedHash, StringComparison.OrdinalIgnoreCase);

            LogOperation(Guid.NewGuid().ToString(), "VerifyHash", algorithm,
                        input[..Math.Min(20, input.Length)], actualHash, isValid,
                        isValid ? null : "Хеши не совпадают");
            return isValid;
        }

        /// <summary>
        /// Генерирует случайную соль заданной длины
        /// </summary>
        /// <param name="length">Длина соли в байтах</param>
        /// <returns>Hex-строка соли</returns>
        /// <exception cref="ArgumentOutOfRangeException">Если length <= 0</exception>
        public string GenerateSalt(int length = 16)
        {
            if (length <= 0) throw new ArgumentOutOfRangeException(nameof(length));

            var bytes = new byte[length];
            using var rng = RandomNumberGenerator.Create();
            rng.GetBytes(bytes);
            return BitConverter.ToString(bytes).Replace("-", "").ToLower();
        }

        /// <summary>
        /// Хеширует строку с солью
        /// </summary>
        /// <param name="input">Входная строка</param>
        /// <param name="salt">Соль</param>
        /// <param name="algorithm">Алгоритм</param>
        /// <returns>Хеш строки с солью</returns>
        /// <exception cref="ArgumentNullException">Если любой параметр пуст</exception>
        /// <exception cref="NotSupportedException">Алгоритм не поддерживается</exception>
        public string HashWithSalt(string input, string salt, string algorithm)
        {
            if (string.IsNullOrEmpty(input) || string.IsNullOrEmpty(salt) ||
                string.IsNullOrEmpty(algorithm))
                throw new ArgumentNullException("Входные данные не могут быть пустыми");

            string result = algorithm switch
            {
                "SHA256" => ComputeSha256(salt + input),
                "SHA512" => ComputeSha512(salt + input),
                "MD5" => ComputeMd5(salt + input),
                _ => throw new NotSupportedException()
            };

            LogOperation(Guid.NewGuid().ToString(), "HashWithSalt", algorithm,
                        "salted", result, true);
            return result;
        }

        /// <summary>
        /// Проверяет пароль с солью.
        /// </summary>
        /// <param name="input">Входной пароль</param>
        /// <param name="salt">Соль</param>
        /// <param name="expectedHash">Ожидаемый хеш</param>
        /// <param name="algorithm">Алгоритм</param>
        /// <returns>True, если пароль верный</returns>
        public bool VerifyWithSalt(string input, string salt, string expectedHash, string algorithm)
        {
            string actual = HashWithSalt(input, salt, algorithm);
            bool isValid = string.Equals(actual, expectedHash, StringComparison.OrdinalIgnoreCase);

            LogOperation(Guid.NewGuid().ToString(), "VerifyWithSalt", algorithm,
                        "salted", actual, isValid,
                        isValid ? null : "Хеши не совпадают");
            return isValid;
        }

        /// <summary>
        /// Добавляет запись в журнал операций
        /// </summary>
        /// <param name="id">Уникальный ID</param>
        /// <param name="operation">Тип операции</param>
        /// <param name="algorithm">Алгоритм</param>
        /// <param name="preview">Превью входных данных</param>
        /// <param name="resultHash">Полученный хеш</param>
        /// <param name="success">Успех операции</param>
        /// <param name="error">Сообщение об ошибке</param>
        public void LogOperation(string id, string operation, string algorithm,
                                string preview, string resultHash, bool success,
                                string error = null)
        {
            _logs.Add(new HashLog(id, operation, algorithm, preview)
            {
                ResultHash = resultHash,
                Success = success,
                ErrorMessage = error
            });
        }

        /// <summary>
        /// Возвращает все логи операций
        /// </summary>
        /// <returns>Список логов</returns>
        public List<HashLog> GetLogs() => _logs;
    }
}